// The salon owner's area: overview, calendar, walk-ins, services, staff, holidays, reviews, settings and onboarding.

import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Plus, Edit, ArrowRight, ChevronLeft, ChevronRight, Check, Circle } from "lucide-react";
import { Field, Empty, StatusBadge, Confirm, Modal, Photo } from "@/components/shared/ui";
import { useStore, useCommand } from "@/lib/api/hooks";
import {
  currentUser,
  availability,
  terminal,
  overlap,
  dayHours,
  defaultWeek,
  describeDay,
  rating,
} from "@/mocks/engine";
import { WeekHoursEditor, GalleryEditor, BookingsChart, envelope, dayNames } from "./owner-parts";
import type { Shop, Staff, Service, Block } from "@/lib/api/contracts";
import { nextDate, indiaDate, formatDate, formatTime, money } from "@/config/brand";
import { Workspace } from "./layout";
import { visibleBookings, BookingRow } from "./appointment";
// An empty salon used as the starting point when an owner adds a new one.
const blankShop = (id: number, ownerId: number): Shop => ({
  id,
  ownerId,
  name: "",
  type: "UNISEX",
  area: "Wright Town",
  address: "",
  description: "",
  image: "gents",
  approval: "DRAFT",
  operational: "ACTIVE",
  services: [],
  start: 9,
  end: 20,
  autoConfirm: false,
  window: 7,
  notice: 30,
  buffer: 5,
  reason: "",
  history: ["Draft created"],
});
// All owner screens; `view` picks which one is showing.
export function Owner({
  view,
  staffId,
}: {
  view:
    | "dashboard"
    | "calendar"
    | "walk-ins"
    | "services"
    | "staff"
    | "schedule"
    | "holidays"
    | "settings"
    | "reviews"
    | "approval"
    | "onboarding";
  staffId?: number;
}) {
  // The current data; the screen re-draws whenever it changes.
  const s = useStore();
  // `cmd` sends changes (save, book, cancel...) to the rule book.
  const cmd = useCommand();
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [shopId, setShopId] = useState(0);
  const [date, setDate] = useState(nextDate(0));
  const [dayMode, setDayMode] = useState("Day");
  const [filterStaff, setFilterStaff] = useState("");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<"service" | "staff" | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [person, setPerson] = useState<Staff | null>(null);
  const [draft, setDraft] = useState<Shop | null>(null);
  const [step, setStep] = useState(0);
  const [walkServices, setWalkServices] = useState<number[]>([]);
  const [walkStaff, setWalkStaff] = useState("");
  const [walkTime, setWalkTime] = useState("");
  const [walkName, setWalkName] = useState("");
  const [blockStaff, setBlockStaff] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [blockEnd, setBlockEnd] = useState(nextDate(1));
  const [saved, setSaved] = useState(false);
  const [blockMode, setBlockMode] = useState<"day" | "range">("day");
  const [blockFrom, setBlockFrom] = useState("13:00");
  const [blockTo, setBlockTo] = useState("15:00");
  const [blockId, setBlockId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stars, setStars] = useState(0);
  const u = s ? currentUser(s) : null;
  if (!s || !u) return null;
  // The salons this owner runs, and the one currently selected.
  const shops = s.shops.filter((x) => u.shopIds.includes(x.id));
  const selected = shops.find((x) => x.id === shopId) ?? shops[0];
  const shop = selected;
  const titles = {
    dashboard: "Your salon, at a glance",
    calendar: "The appointment book",
    "walk-ins": "A chair for your walk-in",
    services: "Your service menu",
    staff: "The people behind the craft",
    schedule: "Working hours",
    holidays: "Holidays & leave",
    settings: "Make it your salon",
    reviews: "From your customers",
    approval: "Your application",
    onboarding: "Bring your salon online",
  };
  // Handy lists for the selected salon: its bookings, today's bookings, team and menu.
  const bookings = visibleBookings(s).filter((b) => b.shopId === shop?.id);
  const today = bookings.filter((b) => indiaDate(new Date(b.startAt)) === indiaDate());
  const team = s.staff.filter((x) => x.shopId === shop?.id);
  const activeStaff = team.filter((x) => x.active);
  const menu = shop?.services ?? [];
  const value =
    draft ??
    (view === "onboarding" ? blankShop(Math.max(...s.shops.map((x) => x.id)) + 1, u.id) : shop);
  // Change part of the salon form without saving yet.
  const update = (patch: Partial<Shop>) => {
    if (value) {
      setDraft({ ...value, ...patch });
      setSaved(false);
    }
  };
  // Save the salon form (and, when onboarding, send it for approval).
  const saveShop = async (submit = false) => {
    if (!value) return;
    if (!value.name.trim() || !value.address.trim()) {
      return;
    }
    try {
      await cmd.mutateAsync({
        kind: "saveShop",
        shop: {
          ...value,
          ...(submit
            ? {
                approval: "PENDING",
                history: [...value.history, "Application submitted for review"],
              }
            : {}),
        },
      });
      setShopId(value.id);
      setSaved(true);
    } catch {
      /* Error toast. */
    }
  };
  const slots = shop
    ? availability(s, shop.id, walkServices, date, walkStaff ? Number(walkStaff) : null)
    : [];
  // Holidays and leave for this salon, plus the start and end of the one being edited.
  const blocks = s.blocks.filter((x) => x.shopId === shop?.id);
  const blockStart =
    blockMode === "day" ? `${date}T00:00:00+05:30` : `${date}T${blockFrom}:00+05:30`;
  const blockFinish =
    blockMode === "day" ? `${blockEnd}T23:59:00+05:30` : `${date}T${blockTo}:00+05:30`;
  const shift = (d: string, by: number) =>
    indiaDate(new Date(new Date(`${d}T12:00:00+05:30`).getTime() + by * 86400000));
  // Existing appointments that would clash with the holiday being entered.
  const conflicts = bookings.filter(
    (b) =>
      !terminal.includes(b.status) &&
      (!blockStaff || b.staffId === Number(blockStaff)) &&
      overlap(blockStart, blockFinish, b.startAt, b.occupiedEnd),
  );
  // Open the pop-up to add or edit a service.
  const openService = (v?: Service) => {
    setService(
      v ?? {
        id: Date.now(),
        name: "",
        category: "Haircut",
        description: "",
        price: 25000,
        minutes: 30,
        active: true,
      },
    );
    setEditor("service");
  };
  // Open the pop-up to add or edit a staff member.
  const openStaff = (v?: Staff) => {
    if (shop) {
      setPerson(
        v ?? {
          id: Date.now(),
          shopId: shop.id,
          name: "",
          serviceIds: [],
          active: true,
          start: shop.start,
          end: shop.end,
        },
      );
      setEditor("staff");
    }
  };
  const onboarding = view === "onboarding";
  const sec = (o: number, tab: number) => (onboarding ? step === o : step === tab);
  // The salon form, shared by 'Shop settings' (as tabs) and 'Add a salon' (as steps).
  const shopForm = value ? (
    <form
      className="form-grid content-narrow"
      onSubmit={async (e) => {
        e.preventDefault();
        if (onboarding && step < 5) {
          setStep((v) => v + 1);
          return;
        }
        await saveShop(onboarding);
      }}
    >
      {onboarding ? (
        <div className="wizard-steps">
          {["Business", "Location", "Photos", "Hours", "Verification", "Review"].map((v, i) => (
            <span key={v} className={step === i ? "active" : ""}>
              <b>{i + 1}</b>
              {v}
            </span>
          ))}
        </div>
      ) : (
        <div className="tabs-row" role="tablist" aria-label="Settings sections">
          {["Profile", "Photos", "Hours", "Booking rules"].map((v, i) => (
            <Button
              type="button"
              role="tab"
              aria-selected={step === i}
              key={v}
              variant={step === i ? "default" : "outline"}
              onClick={() => setStep(i)}
            >
              {v}
            </Button>
          ))}
        </div>
      )}
      {sec(0, 0) && (
        <>
          <Field label="Salon name">
            <input
              className="form-input"
              required
              value={value.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </Field>
          <Field label="Salon type">
            <select
              className="form-input"
              value={value.type}
              onChange={(e) => update({ type: e.target.value as Shop["type"] })}
            >
              {["GENTS", "LADIES", "UNISEX"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="About your salon">
            <textarea
              className="form-input"
              value={value.description}
              onChange={(e) => update({ description: e.target.value })}
            />
          </Field>
          <Field
            label="Public contact number (optional)"
            hint="Shown on your salon page. Not verified in this demo."
          >
            <input
              className="form-input"
              type="tel"
              value={value.phone ?? ""}
              onChange={(e) => update({ phone: e.target.value })}
            />
          </Field>
        </>
      )}
      {sec(1, 0) && (
        <>
          <Field label="City">
            <input className="form-input" disabled value="Jabalpur" />
          </Field>
          <Field label="Area">
            <select
              className="form-input"
              value={value.area}
              onChange={(e) => update({ area: e.target.value })}
            >
              {["Wright Town", "Vijay Nagar", "Napier Town", "Civil Lines", "Gorakhpur"].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
          </Field>
          <Field label="Street address">
            <input
              className="form-input"
              required
              value={value.address}
              onChange={(e) => update({ address: e.target.value })}
            />
          </Field>
          <Field label="Pincode (optional)">
            <input
              className="form-input"
              inputMode="numeric"
              pattern="[0-9]{6}"
              title="Enter a 6-digit pincode"
              value={value.pincode ?? ""}
              onChange={(e) => update({ pincode: e.target.value })}
            />
          </Field>
        </>
      )}
      {sec(2, 1) && <GalleryEditor shop={value} onChange={(gallery) => update({ gallery })} />}
      {sec(3, 2) && (
        <WeekHoursEditor
          label="Opening hours"
          value={value.hours}
          base={value}
          onChange={(hours) => update({ hours, ...envelope(hours, value) })}
        />
      )}
      {sec(3, 3) && (
        <>
          <div className="two-col">
            <Field label="Booking window (days)" hint="Default 7, up to 15.">
              <input
                className="form-input"
                type="number"
                min={1}
                max={15}
                value={value.window}
                onChange={(e) => update({ window: Number(e.target.value) })}
              />
            </Field>
            <Field label="Minimum notice (minutes)" hint="Default 30, at least 15.">
              <input
                className="form-input"
                type="number"
                min={15}
                value={value.notice}
                onChange={(e) => update({ notice: Number(e.target.value) })}
              />
            </Field>
          </div>
          <Field label="Cleaning buffer (minutes)" hint="Default 5.">
            <input
              className="form-input"
              type="number"
              min={0}
              value={value.buffer}
              onChange={(e) => update({ buffer: Number(e.target.value) })}
            />
          </Field>
          <label className="filter-option">
            <input
              type="checkbox"
              checked={value.autoConfirm}
              onChange={(e) => update({ autoConfirm: e.target.checked })}
            />
            Automatically confirm available appointments
          </label>
        </>
      )}
      {/* ===== Onboarding step 5 ===== */}
      {onboarding && step === 4 && (
        <>
          <h2 className="data-title">Verification (demo)</h2>
          <p className="notice-box">
            This demo never collects Aadhaar, PAN, licences or any real identity document, so there
            is nothing to upload here. Your application is reviewed on the details and photos you
            entered.
          </p>
          <label className="filter-option">
            <input type="checkbox" required />I confirm this is a fictional salon and I have entered
            no real identity details.
          </label>
        </>
      )}
      {/* ===== Onboarding step 6 ===== */}
      {onboarding && step === 5 && (
        <>
          <h2 className="data-title">{value.name}</h2>
          <div className="h-40 overflow-hidden rounded">
            <Photo shop={value} />
          </div>
          <p className="notice-box">
            {value.address}
            {value.pincode ? ` · ${value.pincode}` : ""}
            <br />
            {value.type} · {value.gallery?.length ?? 1} photo(s)
            <br />
            Booking window: {value.window} days
            <br />
            Synthetic application only. Admin approval is required before discovery.
          </p>
          {dayNames.map((d, i) => (
            <div className="summary-line" key={d}>
              <span>{d}</span>
              <span>{describeDay((value.hours ?? defaultWeek(value.start, value.end))[i])}</span>
            </div>
          ))}
        </>
      )}
      <div className="flex flex-wrap gap-3">
        {onboarding && step > 0 && (
          <Button type="button" variant="outline" onClick={() => setStep((v) => v - 1)}>
            Back
          </Button>
        )}
        <Button disabled={cmd.isPending}>
          {!onboarding ? "Save settings" : step === 5 ? "Submit application" : "Continue"}
          <ArrowRight />
        </Button>
        {onboarding && (
          <Button
            type="button"
            variant="outline"
            disabled={!value.name || !value.address}
            onClick={() => void saveShop()}
          >
            Save draft
          </Button>
        )}
      </div>
      {draft && !saved && (
        <p className="notice-box" role="status">
          You have unsaved changes.
        </p>
      )}
      {saved && (
        <p className="notice-box" role="status">
          {onboarding
            ? "Your local application is saved. Use the shop switcher to revisit it."
            : "Settings saved to this local demo."}
        </p>
      )}
      {!onboarding && value.approval === "APPROVED" && (
        <p className="text-xs text-muted-foreground">
          Changes to an approved salon apply straight away in this demo. Whether they need a fresh
          review is still to be agreed for the live service.
        </p>
      )}
    </form>
  ) : null;
  // The appointments shown on the calendar after the date, staff and status filters.
  const calRows = bookings
    .filter(
      (b) =>
        (!filterStaff || b.staffId === Number(filterStaff)) &&
        (!statusFilter || b.status === statusFilter) &&
        (dayMode === "Day"
          ? indiaDate(new Date(b.startAt)) === date
          : indiaDate(new Date(b.startAt)) >= date &&
            indiaDate(new Date(b.startAt)) <= shift(date, 6)),
    )
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
  // The 'get your salon ready' checklist on the overview.
  const checklist = shop
    ? [
        { name: "Describe your salon", done: !!shop.description.trim() },
        { name: "Set opening hours", done: !!shop.hours },
        { name: "Add at least one service", done: menu.some((x) => x.active) },
        {
          name: "Add a team member with service skills",
          done: activeStaff.some((x) => x.serviceIds.length > 0),
        },
        { name: "Get marketplace approval", done: shop.approval === "APPROVED" },
      ]
    : [];
  // Load an existing holiday or leave into the form for editing.
  const editBlock = (b: Block) => {
    const d = indiaDate(new Date(b.startAt));
    const hm = (iso: string) =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(iso));
    const full = hm(b.startAt) === "00:00" && hm(b.endAt) === "23:59";
    setBlockId(b.id);
    setDate(d);
    setBlockEnd(indiaDate(new Date(b.endAt)));
    setBlockMode(full ? "day" : "range");
    if (!full) {
      setBlockFrom(hm(b.startAt));
      setBlockTo(hm(b.endAt));
    }
    setBlockStaff(b.staffId ? String(b.staffId) : "");
    setBlockReason(b.reason);
    setSaved(false);
  };
  const shopReviews = s.reviews.filter((x) => x.shopId === shop?.id && !x.hidden);
  const focus = view === "schedule" ? team.find((x) => x.id === staffId) : undefined;
  return (
    <Workspace>
      <div className="workspace-header">
        <div>
          <div className="eyebrow">Salon owner workspace</div>
          <h1>{titles[view]}</h1>
          <p>
            {view === "onboarding"
              ? "A fictional shop draft, ready for review."
              : shop
                ? `${shop.name} · ${formatDate(new Date().toISOString())}`
                : "Start by adding your first salon."}
          </p>
        </div>
        {shops.length > 0 && view !== "onboarding" && (
          <select
            aria-label="Current salon"
            value={shop?.id ?? ""}
            onChange={(e) => {
              setShopId(Number(e.target.value));
              setDraft(null);
              setWalkServices([]);
              setWalkTime("");
              setSaved(false);
            }}
          >
            {shops.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {!shop && view !== "onboarding" ? (
        <Empty
          title="Your first salon starts here"
          description="Create a draft and submit it for the administrator to review."
          action={
            <Button asChild>
              <Link to="/owner/onboarding">Add a salon</Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* ===== Screen: Overview ===== */}
          {view === "dashboard" && shop && (
            <>
              <div className="flex justify-between gap-3 mb-6">
                <div className="flex gap-2">
                  <StatusBadge value={shop.approval} />
                  <StatusBadge value={shop.operational} />
                </div>
                <div className="record-actions">
                  <Button
                    variant="outline"
                    onClick={() =>
                      cmd.mutate({
                        kind: "shopDecision",
                        shopId: shop.id,
                        operational: shop.operational === "PAUSED" ? "ACTIVE" : "PAUSED",
                        reason: "Owner operational update",
                      })
                    }
                    disabled={shop.operational === "SUSPENDED"}
                  >
                    {shop.operational === "PAUSED" ? "Resume bookings" : "Pause bookings"}
                  </Button>
                  <Button asChild>
                    <Link to="/owner/walk-ins">
                      <Plus />
                      Add walk-in
                    </Link>
                  </Button>
                </div>
              </div>
              <div className="stats">
                {[
                  { label: "Today’s appointments", value: today.length },
                  {
                    label: "Awaiting your approval",
                    value: bookings.filter((x) => x.status === "AWAITING_APPROVAL").length,
                  },
                  {
                    label: "Completed today",
                    value: today.filter((x) => x.status === "COMPLETED").length,
                  },
                  {
                    label: "Estimated completed service value",
                    value: money(
                      today
                        .filter((x) => x.status === "COMPLETED")
                        .reduce((a, b) => a + b.total, 0),
                    ),
                  },
                ].map((x) => (
                  <div className="stat" key={x.label}>
                    <p>{x.label}</p>
                    <strong>{x.value}</strong>
                  </div>
                ))}
              </div>
              {checklist.some((x) => !x.done) && (
                <>
                  <h2 className="data-title">Getting set up</h2>
                  <ul className="checklist">
                    {checklist.map((x) => (
                      <li key={x.name}>
                        {x.done ? (
                          <Check size={15} aria-hidden />
                        ) : (
                          <Circle size={15} aria-hidden />
                        )}
                        <span>
                          {x.name} — {x.done ? "done" : "to do"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h2 className="data-title">Appointments in the next 7 days</h2>
              <BookingsChart bookings={bookings} />
              <h2 className="data-title">Requests waiting for you</h2>
              {bookings.filter((x) => x.status === "AWAITING_APPROVAL").length ? (
                bookings
                  .filter((x) => x.status === "AWAITING_APPROVAL")
                  .map((b) => <BookingRow key={b.id} booking={b} state={s} />)
              ) : (
                <Empty
                  title="No pending requests"
                  description="Customer requests will appear here. Pending requests reserve capacity for 15 minutes."
                />
              )}
              <h2 className="data-title mt-8">Today’s appointment book</h2>
              {today.length ? (
                today.map((b) => <BookingRow key={b.id} booking={b} state={s} />)
              ) : (
                <Empty
                  title="A little room in your day"
                  description="No appointments scheduled for today."
                />
              )}
              <h2 className="data-title mt-8">Upcoming appointments</h2>
              {bookings
                .filter(
                  (x) =>
                    !terminal.includes(x.status) && indiaDate(new Date(x.startAt)) !== indiaDate(),
                )
                .map((b) => (
                  <BookingRow key={b.id} booking={b} state={s} />
                ))}
              <p className="text-xs text-muted-foreground mt-4">
                Service value is an estimate, not verified revenue or recorded payment.
              </p>
            </>
          )}
          {/* ===== Screen: Calendar ===== */}
          {view === "calendar" && (
            <>
              <div className="flex flex-wrap gap-3 mb-6">
                <div className="tabs-row mb-0">
                  {["Day", "Week"].map((x) => (
                    <Button
                      key={x}
                      variant={dayMode === x ? "default" : "outline"}
                      onClick={() => setDayMode(x)}
                    >
                      {x}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  aria-label={dayMode === "Day" ? "Previous day" : "Previous week"}
                  onClick={() => setDate(shift(date, dayMode === "Day" ? -1 : -7))}
                >
                  <ChevronLeft />
                </Button>
                <input
                  aria-label="Calendar date"
                  type="date"
                  className="form-input max-w-44"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <Button
                  variant="outline"
                  aria-label={dayMode === "Day" ? "Next day" : "Next week"}
                  onClick={() => setDate(shift(date, dayMode === "Day" ? 1 : 7))}
                >
                  <ChevronRight />
                </Button>
                <Button variant="outline" onClick={() => setDate(nextDate(0))}>
                  Today
                </Button>
                <select
                  aria-label="Filter calendar staff"
                  className="max-w-48"
                  value={filterStaff}
                  onChange={(e) => setFilterStaff(e.target.value)}
                >
                  <option value="">All staff</option>
                  {team.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter calendar status"
                  className="max-w-48"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {[
                    "AWAITING_APPROVAL",
                    "CONFIRMED",
                    "CHECKED_IN",
                    "IN_SERVICE",
                    "COMPLETED",
                    "CANCELLED",
                    "REJECTED",
                    "NO_SHOW",
                    "EXPIRED",
                  ].map((x) => (
                    <option key={x} value={x}>
                      {x.toLowerCase().replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                {dayMode === "Day"
                  ? formatDate(`${date}T12:00:00+05:30`)
                  : `${formatDate(`${date}T12:00:00+05:30`)} – ${formatDate(`${shift(date, 6)}T12:00:00+05:30`)}`}{" "}
                · {shop ? describeDay(dayHours(shop, date)) : ""} · {calRows.length} appointment(s)
              </p>
              {calRows.map((b) => (
                <BookingRow key={b.id} booking={b} state={s} />
              ))}
              {s.blocks
                .filter(
                  (x) =>
                    x.shopId === shop?.id &&
                    x.status === "APPROVED" &&
                    overlap(
                      `${date}T00:00:00+05:30`,
                      `${shift(date, dayMode === "Day" ? 0 : 6)}T23:59:00+05:30`,
                      x.startAt,
                      x.endAt,
                    ),
                )
                .map((x) => (
                  <p className="notice-box mb-3" key={x.id}>
                    Blocked: {x.reason} ·{" "}
                    {team.find((v) => v.id === x.staffId)?.name ?? "Whole salon"} ·{" "}
                    {formatDate(x.startAt)} {formatTime(x.startAt)} – {formatDate(x.endAt)}{" "}
                    {formatTime(x.endAt)}
                  </p>
                ))}
              {!calRows.length && (
                <Empty
                  title="An open appointment book"
                  description="No appointments match this date and these filters. Online appointments and walk-ins share the same calendar."
                />
              )}
            </>
          )}
          {/* ===== Screen: Walk-ins ===== */}
          {view === "walk-ins" && shop && (
            <form
              className="form-grid content-narrow"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await cmd.mutateAsync({
                    kind: "book",
                    shopId: shop.id,
                    serviceIds: walkServices,
                    staffId: walkStaff ? Number(walkStaff) : null,
                    startAt: walkTime,
                    intent: crypto.randomUUID(),
                    walkIn: walkName,
                  });
                  setWalkTime("");
                  setSaved(true);
                } catch {
                  /* Error toast. */
                }
              }}
            >
              <h2 className="data-title">Choose services</h2>
              {menu
                .filter((x) => x.active)
                .map((v) => (
                  <label className="filter-option" key={v.id}>
                    <input
                      type="checkbox"
                      checked={walkServices.includes(v.id)}
                      onChange={(e) => {
                        setWalkServices((a) =>
                          e.target.checked ? [...a, v.id] : a.filter((x) => x !== v.id),
                        );
                        setWalkTime("");
                      }}
                    />
                    {v.name} · {money(v.price)} · {v.minutes} min
                  </label>
                ))}
              <Field label="Team member">
                <select
                  className="form-input"
                  value={walkStaff}
                  onChange={(e) => {
                    setWalkStaff(e.target.value);
                    setWalkTime("");
                  }}
                >
                  <option value="">Any eligible staff</option>
                  {activeStaff
                    .filter((x) => walkServices.every((v) => x.serviceIds.includes(v)))
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Date">
                <input
                  className="form-input"
                  type="date"
                  min={nextDate(0)}
                  max={nextDate(shop.window - 1)}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setWalkTime("");
                  }}
                />
              </Field>
              <Field label="Available start time">
                <select
                  className="form-input"
                  required
                  value={walkTime}
                  onChange={(e) => setWalkTime(e.target.value)}
                >
                  <option value="">Choose a time</option>
                  {slots.map((x) => (
                    <option key={x.startAt} value={x.startAt}>
                      {formatTime(x.startAt)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Guest label (optional)">
                <input
                  className="form-input"
                  value={walkName}
                  onChange={(e) => setWalkName(e.target.value)}
                  placeholder="Walk-in guest"
                />
              </Field>
              <div className="notice-box">
                {money(
                  menu.filter((x) => walkServices.includes(x.id)).reduce((a, v) => a + v.price, 0),
                )}{" "}
                ·{" "}
                {menu.filter((x) => walkServices.includes(x.id)).reduce((a, v) => a + v.minutes, 0)}{" "}
                min. The same staff capacity and cleaning buffer apply to online appointments.
              </div>
              <Button disabled={!walkServices.length || !walkTime || cmd.isPending}>
                Create walk-in appointment
              </Button>
              {saved && (
                <p className="notice-box">
                  Walk-in saved. It is now in your calendar and staff agenda.
                </p>
              )}
            </form>
          )}
          {/* ===== Screen: Services ===== */}
          {view === "services" && (
            <>
              <div className="flex justify-between gap-3 mb-5">
                <input
                  className="form-input max-w-sm"
                  aria-label="Search services"
                  placeholder="Search your service menu"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Button onClick={() => openService()}>
                  <Plus />
                  Add service
                </Button>
              </div>
              <div className="record-list">
                {menu
                  .filter((v) => v.name.toLowerCase().includes(query.toLowerCase()))
                  .map((v) => (
                    <div className="record-row" key={v.id}>
                      <div>
                        <h3>{v.name}</h3>
                        <p>
                          {v.category} · {money(v.price)} · {v.minutes} min ·{" "}
                          {team.filter((x) => x.serviceIds.includes(v.id) && x.active).length}{" "}
                          assigned staff
                        </p>
                      </div>
                      <div className="record-actions">
                        <StatusBadge value={v.active ? "ACTIVE" : "Inactive"} />
                        <Button variant="outline" size="sm" onClick={() => openService(v)}>
                          <Edit />
                          Edit
                        </Button>
                        <Confirm
                          title={v.active ? "Deactivate service?" : "Reactivate service?"}
                          description="Historical booking prices and durations remain unchanged."
                          onConfirm={() =>
                            cmd.mutateAsync({
                              kind: "saveService",
                              shopId: shop?.id ?? 0,
                              service: { ...v, active: !v.active },
                            })
                          }
                        >
                          {v.active ? "Deactivate" : "Reactivate"}
                        </Confirm>
                      </div>
                    </div>
                  ))}
              </div>
              {!menu.length && (
                <Empty
                  title="Build your menu"
                  description="Add your first service and assign staff to make it bookable."
                />
              )}
            </>
          )}
          {/* ===== Screen: Staff ===== */}
          {(view === "staff" || view === "schedule") && (
            <>
              <div className="flex justify-between gap-3 mb-5">
                <input
                  className="form-input max-w-sm"
                  aria-label="Search staff"
                  placeholder="Search your team"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <Button onClick={() => openStaff()}>
                  <Plus />
                  Invite or add staff
                </Button>
              </div>
              <div className="record-list">
                {team
                  .filter(
                    (v) =>
                      (!staffId || v.id === staffId) &&
                      v.name.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((st) => (
                    <div className="record-row" key={st.id}>
                      <div>
                        <h3>{st.name}</h3>
                        <p>
                          Today: {describeDay(dayHours(st, indiaDate()))} · {st.serviceIds.length}{" "}
                          service skills{st.email ? ` · ${st.email}` : ""} ·{" "}
                          {today.filter((b) => b.staffId === st.id).length} appointments today
                        </p>
                      </div>
                      <div className="record-actions">
                        <StatusBadge value={st.active ? "ACTIVE" : "Inactive"} />
                        <Button variant="outline" size="sm" onClick={() => openStaff(st)}>
                          Edit hours & skills
                        </Button>
                        <Button variant="link" size="sm" asChild>
                          <Link
                            to="/owner/staff/$staffId/schedule"
                            params={{ staffId: String(st.id) }}
                          >
                            Schedule
                          </Link>
                        </Button>
                        <Confirm
                          title={st.active ? "Deactivate staff?" : "Reactivate staff?"}
                          description="Existing appointments are not moved or cancelled. Resolve those separately."
                          onConfirm={() =>
                            cmd.mutateAsync({
                              kind: "saveStaff",
                              staff: { ...st, active: !st.active },
                            })
                          }
                        >
                          {st.active ? "Deactivate" : "Reactivate"}
                        </Confirm>
                      </div>
                    </div>
                  ))}
              </div>
              {focus && (
                <div className="two-col mt-8">
                  <section>
                    <h2 className="data-title">{focus.name}’s working week</h2>
                    {dayNames.map((d, i) => (
                      <div className="summary-line" key={d}>
                        <span>{d}</span>
                        <span>
                          {describeDay((focus.hours ?? defaultWeek(focus.start, focus.end))[i])}
                        </span>
                      </div>
                    ))}
                    <div className="record-actions mt-4">
                      <Button variant="outline" size="sm" onClick={() => openStaff(focus)}>
                        Edit hours, breaks & skills
                      </Button>
                      <Button variant="link" size="sm" asChild>
                        <Link to="/owner/holidays">Add leave</Link>
                      </Button>
                      <Button variant="link" size="sm" asChild>
                        <Link to="/owner/staff">All staff</Link>
                      </Button>
                    </div>
                    <h2 className="data-title mt-8">Leave and time blocks</h2>
                    {blocks
                      .filter((b) => b.staffId === focus.id || b.staffId === null)
                      .map((b) => (
                        <div className="record-row mb-3" key={b.id}>
                          <div>
                            <h3>{b.reason}</h3>
                            <p>
                              {formatDate(b.startAt)} {formatTime(b.startAt)} –{" "}
                              {formatDate(b.endAt)} {formatTime(b.endAt)} ·{" "}
                              {b.staffId ? focus.name : "Whole salon"}
                            </p>
                          </div>
                          <StatusBadge value={b.status} />
                        </div>
                      ))}
                    {!blocks.some((b) => b.staffId === focus.id || b.staffId === null) && (
                      <Empty
                        title="No leave recorded"
                        description="Leave and holidays for this team member appear here."
                      />
                    )}
                  </section>
                  <section>
                    <h2 className="data-title">Upcoming appointments</h2>
                    {bookings
                      .filter((b) => b.staffId === focus.id && !terminal.includes(b.status))
                      .map((b) => (
                        <BookingRow key={b.id} booking={b} state={s} />
                      ))}
                    {!bookings.some(
                      (b) => b.staffId === focus.id && !terminal.includes(b.status),
                    ) && (
                      <Empty
                        title="Nothing booked yet"
                        description="Appointments assigned to this team member appear here."
                      />
                    )}
                  </section>
                </div>
              )}
              <p className="notice-box mt-5">
                Staff records are local demo data. An invitation is simulated: no email is sent, and
                a demo staff sign-in is created with the password Demo123!.
              </p>
            </>
          )}
          {/* ===== Screen: Holidays and leave ===== */}
          {view === "holidays" && shop && (
            <div className="two-col">
              <form
                className="form-grid self-start"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await cmd.mutateAsync({
                      kind: "block",
                      block: {
                        id: blockId || crypto.randomUUID(),
                        shopId: shop.id,
                        staffId: blockStaff ? Number(blockStaff) : null,
                        startAt: blockStart,
                        endAt: blockFinish,
                        reason: blockReason,
                        status: "APPROVED",
                      },
                    });
                    setBlockReason("");
                    setBlockId("");
                    setSaved(true);
                  } catch {
                    /* Error toast. */
                  }
                }}
              >
                <h2 className="data-title">
                  {blockId ? "Edit this block" : "Add a holiday or time block"}
                </h2>
                <div className="tabs-row mb-0">
                  {(
                    [
                      ["day", "Full days"],
                      ["range", "Part of a day"],
                    ] as const
                  ).map(([k, v]) => (
                    <Button
                      type="button"
                      key={k}
                      variant={blockMode === k ? "default" : "outline"}
                      onClick={() => setBlockMode(k)}
                    >
                      {v}
                    </Button>
                  ))}
                </div>
                <Field label="Applies to">
                  <select
                    className="form-input"
                    value={blockStaff}
                    onChange={(e) => setBlockStaff(e.target.value)}
                  >
                    <option value="">Entire salon</option>
                    {team.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={blockMode === "day" ? "From date" : "Date"}>
                  <input
                    className="form-input"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </Field>
                {blockMode === "day" ? (
                  <Field label="Through date">
                    <input
                      className="form-input"
                      type="date"
                      min={date}
                      required
                      value={blockEnd}
                      onChange={(e) => setBlockEnd(e.target.value)}
                    />
                  </Field>
                ) : (
                  <div className="two-col">
                    <Field label="From time">
                      <input
                        className="form-input"
                        type="time"
                        required
                        value={blockFrom}
                        onChange={(e) => setBlockFrom(e.target.value)}
                      />
                    </Field>
                    <Field label="To time">
                      <input
                        className="form-input"
                        type="time"
                        required
                        value={blockTo}
                        onChange={(e) => setBlockTo(e.target.value)}
                      />
                    </Field>
                  </div>
                )}
                <Field label="Reason">
                  <input
                    className="form-input"
                    required
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                  />
                </Field>
                <p className="notice-box">
                  {conflicts.length} appointment conflict(s).{" "}
                  {conflicts.length
                    ? "Cancel or reschedule conflicting appointments before applying."
                    : "No overlapping appointments in the selected interval."}
                </p>
                {conflicts.map((b) => (
                  <BookingRow booking={b} state={s} key={b.id} />
                ))}
                <div className="flex flex-wrap gap-3">
                  <Button disabled={!!conflicts.length || cmd.isPending}>
                    {blockId ? "Save changes" : "Apply block"}
                  </Button>
                  {blockId && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setBlockId("");
                        setBlockReason("");
                      }}
                    >
                      Cancel editing
                    </Button>
                  )}
                </div>
                {saved && (
                  <p className="notice-box" role="status">
                    Unavailability saved to this demo.
                  </p>
                )}
              </form>
              <section>
                <h2 className="data-title">Blocks & staff leave requests</h2>
                <div className="record-list">
                  {[...blocks]
                    .sort((a, b) => a.startAt.localeCompare(b.startAt))
                    .map((b) => (
                      <div className="record-row" key={b.id}>
                        <div>
                          <h3>{b.reason}</h3>
                          <p>
                            {formatDate(b.startAt)} {formatTime(b.startAt)} – {formatDate(b.endAt)}{" "}
                            {formatTime(b.endAt)} ·{" "}
                            {team.find((x) => x.id === b.staffId)?.name ?? "Whole salon"}
                          </p>
                          <StatusBadge value={b.status} />
                        </div>
                        <div className="record-actions">
                          {b.status === "PENDING" && (
                            <>
                              <Confirm
                                title="Approve leave?"
                                description="Approval is blocked if active appointments overlap."
                                onConfirm={() =>
                                  cmd.mutateAsync({
                                    kind: "blockDecision",
                                    id: b.id,
                                    status: "APPROVED",
                                  })
                                }
                              >
                                Approve
                              </Confirm>
                              <Confirm
                                title="Reject leave?"
                                description="The request will be marked rejected."
                                onConfirm={() =>
                                  cmd.mutateAsync({
                                    kind: "blockDecision",
                                    id: b.id,
                                    status: "REJECTED",
                                  })
                                }
                              >
                                Reject
                              </Confirm>
                            </>
                          )}
                          {b.status === "APPROVED" && (
                            <Button variant="outline" size="sm" onClick={() => editBlock(b)}>
                              <Edit />
                              Edit
                            </Button>
                          )}
                          <Confirm
                            title="Remove this block?"
                            description="The time becomes bookable again. Existing appointments are not changed."
                            onConfirm={() => cmd.mutateAsync({ kind: "removeBlock", id: b.id })}
                          >
                            Remove
                          </Confirm>
                        </div>
                      </div>
                    ))}
                </div>
                {!blocks.length && (
                  <Empty
                    title="No time blocks"
                    description="Add a holiday or review staff leave here."
                  />
                )}
              </section>
            </div>
          )}
          {/* ===== Screen: Shop settings ===== */}
          {view === "settings" && shop && (
            <>
              <div className="flex gap-3 mb-6">
                <StatusBadge value={shop.operational} />
                <Confirm
                  title={shop.operational === "PAUSED" ? "Resume bookings?" : "Pause bookings?"}
                  description="Existing appointments remain in the calendar. This only affects new bookings."
                  onConfirm={(reason) =>
                    cmd.mutateAsync({
                      kind: "shopDecision",
                      shopId: shop.id,
                      operational: shop.operational === "PAUSED" ? "ACTIVE" : "PAUSED",
                      reason,
                    })
                  }
                >
                  {shop.operational === "PAUSED" ? "Resume" : "Pause"}
                </Confirm>
                <Button variant="link" asChild>
                  <Link to="/shops/$shopId" params={{ shopId: String(shop.id) }}>
                    Public preview
                  </Link>
                </Button>
              </div>
              {shopForm}
              <p className="text-xs text-muted-foreground mt-5">
                Need help with your salon?{" "}
                <Link className="text-primary font-semibold" to="/owner/support">
                  Contact support
                </Link>
              </p>
            </>
          )}
          {view === "onboarding" && shopForm}
          {/* ===== Screen: Approval status ===== */}
          {view === "approval" && shop && (
            <div className="content-narrow">
              <StatusBadge value={shop.approval} />
              <h2 className="data-title mt-5">{shop.name}</h2>
              {shop.reason && <p className="notice-box">Administrator note: {shop.reason}</p>}
              <ul className="timeline">
                {shop.history.map((h, i) => (
                  <li key={i}>{h.split("|")[1] ?? h}</li>
                ))}
              </ul>
              {["DRAFT", "CHANGES_REQUESTED", "REJECTED"].includes(shop.approval) && (
                <>
                  <Button asChild variant="outline">
                    <Link to="/owner/settings">Edit application</Link>
                  </Button>
                  <Button
                    className="ml-3"
                    onClick={() =>
                      cmd.mutate({
                        kind: "shopDecision",
                        shopId: shop.id,
                        approval: "PENDING",
                        reason: "Owner resubmitted corrections",
                      })
                    }
                  >
                    Submit for review
                  </Button>
                </>
              )}
              <p className="text-xs text-muted-foreground mt-5">
                Approval is a marketplace review, not government certification.
              </p>
            </div>
          )}
          {/* ===== Screen: Reviews ===== */}
          {view === "reviews" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <p className="text-sm">
                  {shop ? (rating(s, shop.id).average?.toFixed(1) ?? "No rating yet") : ""} ·{" "}
                  {shopReviews.length} review(s)
                </p>
                <select
                  aria-label="Filter reviews by rating"
                  className="max-w-48"
                  value={stars}
                  onChange={(e) => setStars(Number(e.target.value))}
                >
                  <option value={0}>All ratings</option>
                  {[5, 4, 3, 2, 1].map((v) => (
                    <option key={v} value={v}>
                      {v} stars
                    </option>
                  ))}
                </select>
              </div>
              {shopReviews
                .filter((r) => !stars || r.rating === stars)
                .map((r) => (
                  <div className="record-row mb-3" key={r.id}>
                    <div>
                      <h3>
                        {r.customerName} · {"★".repeat(r.rating)}
                        <span className="sr-only"> {r.rating} out of 5</span>
                      </h3>
                      <p>{r.text}</p>
                      <p>{formatDate(r.date)}</p>
                    </div>
                    <Confirm
                      title="Report review?"
                      description="Creates a support ticket for administrator review. The review is not hidden automatically."
                      onConfirm={(reason) =>
                        cmd.mutateAsync({
                          kind: "ticket",
                          category: "Review report",
                          subject: `Review report: ${r.customerName}, ${formatDate(r.date)}`,
                          description: `${reason}\n\nReported review: “${r.text}”`,
                        })
                      }
                    >
                      Report
                    </Confirm>
                  </div>
                ))}
              {!shopReviews.some((r) => !stars || r.rating === stars) && (
                <Empty
                  title={shopReviews.length ? "No reviews with this rating" : "No reviews yet"}
                  description="Completed customer appointments can receive reviews."
                />
              )}
            </>
          )}
        </>
      )}
      <Modal
        title={editor === "service" ? "Your service details" : "Your team member"}
        description={
          editor === "service"
            ? "Prices and durations on existing bookings remain unchanged."
            : "Local demo staff record. Invitations are simulated; no email is sent."
        }
        open={!!editor}
        onClose={() => setEditor(null)}
      >
        {editor === "service" && service && shop && (
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await cmd.mutateAsync({ kind: "saveService", shopId: shop.id, service });
                setEditor(null);
              } catch {
                /* Error toast. */
              }
            }}
          >
            <Field label="Service name">
              <input
                className="form-input"
                required
                value={service.name}
                onChange={(e) => setService({ ...service, name: e.target.value })}
              />
            </Field>
            <Field label="Category">
              <select
                className="form-input"
                value={service.category}
                onChange={(e) => setService({ ...service, category: e.target.value })}
              >
                {[
                  "Haircut",
                  "Beard",
                  "Hair color",
                  "Facial",
                  "Spa",
                  "Women's grooming",
                  "Bridal/Makeup",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Field label="Description">
              <textarea
                className="form-input"
                value={service.description}
                onChange={(e) => setService({ ...service, description: e.target.value })}
              />
            </Field>
            <div className="two-col">
              <Field label="Price (INR)">
                <input
                  className="form-input"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={service.price / 100}
                  onChange={(e) =>
                    setService({ ...service, price: Math.round(Number(e.target.value) * 100) })
                  }
                />
              </Field>
              <Field label="Duration (minutes)">
                <input
                  className="form-input"
                  type="number"
                  min={5}
                  step={5}
                  required
                  value={service.minutes}
                  onChange={(e) => setService({ ...service, minutes: Number(e.target.value) })}
                />
              </Field>
            </div>
            <p className="text-xs text-muted-foreground">
              Assign this service from Staff → Edit hours & skills after saving.
            </p>
            <Button disabled={cmd.isPending}>Save service</Button>
          </form>
        )}
        {editor === "staff" && person && (
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await cmd.mutateAsync({ kind: "saveStaff", staff: person });
                setEditor(null);
              } catch {
                /* Error toast. */
              }
            }}
          >
            <Field label="Display name">
              <input
                className="form-input"
                required
                value={person.name}
                onChange={(e) => setPerson({ ...person, name: e.target.value })}
              />
            </Field>
            <Field
              label="Email for a simulated invitation (optional)"
              hint="No email is sent. Saving creates a demo staff sign-in with the password Demo123!."
            >
              <input
                className="form-input"
                type="email"
                disabled={s.users.some((x) => x.staffId === person.id)}
                value={person.email ?? s.users.find((x) => x.staffId === person.id)?.email ?? ""}
                onChange={(e) => {
                  const { email: _old, ...rest } = person;
                  setPerson(e.target.value ? { ...rest, email: e.target.value } : rest);
                }}
              />
            </Field>
            <WeekHoursEditor
              label={`Working hours (salon: ${shop?.start ?? 0}:00–${shop?.end ?? 24}:00)`}
              value={person.hours}
              base={person}
              onChange={(hours) => setPerson({ ...person, hours, ...envelope(hours, person) })}
            />
            <h3 className="text-xs font-semibold">Assigned services</h3>
            {menu
              .filter((x) => x.active)
              .map((v) => (
                <label className="filter-option" key={v.id}>
                  <input
                    type="checkbox"
                    checked={person.serviceIds.includes(v.id)}
                    onChange={(e) =>
                      setPerson({
                        ...person,
                        serviceIds: e.target.checked
                          ? [...person.serviceIds, v.id]
                          : person.serviceIds.filter((x) => x !== v.id),
                      })
                    }
                  />
                  {v.name}
                </label>
              ))}
            <Button disabled={cmd.isPending}>Save staff record</Button>
          </form>
        )}
      </Modal>
    </Workspace>
  );
}
