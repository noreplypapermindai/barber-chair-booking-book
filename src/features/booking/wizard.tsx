// The three-step booking flow (services -> time -> review) and the confirmation page.

import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Plus, ArrowRight, ArrowLeft, MapPin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Photo, Empty, ErrorState, StatusBadge } from "@/components/shared/ui";
import { useStore, useCommand } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { currentUser } from "@/mocks/engine";
import { nextDate, money, formatDate, formatTime } from "@/config/brand";
// The booking choices kept in the page address, so a reload does not lose them.
export interface BookingSearch {
  services?: string;
  staff?: number;
  date?: string;
  start?: string;
}

// The booking flow. `step` says which of the three steps is showing.
export function Wizard({
  shopId,
  step,
  search,
}: {
  shopId: number;
  step: "services" | "slot" | "review";
  search: BookingSearch;
}) {
  // The current data; the screen re-draws whenever it changes.
  const state = useStore();
  // `cmd` sends changes (save, book, cancel...) to the rule book.
  const cmd = useCommand();
  const nav = useNavigate();
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [selected, setSelected] = useState<number[]>(
    (search.services ?? "").split(",").map(Number).filter(Boolean),
  );
  const [staff, setStaff] = useState<number | null>(search.staff ?? null);
  const [date, setDate] = useState(search.date || nextDate(1));
  const [start, setStart] = useState(search.start || "");
  const [consent, setConsent] = useState(false);
  // A one-time id so a double click cannot create two bookings.
  const [intent] = useState(() => crypto.randomUUID());
  const shop = state?.shops.find((x) => x.id === shopId);
  const services = shop?.services.filter((x) => x.active && selected.includes(x.id)) ?? [];
  const eligible =
    state?.staff.filter(
      (x) => x.shopId === shopId && x.active && services.every((v) => x.serviceIds.includes(v.id)),
    ) ?? [];
  // Ask for the free times whenever the services, date or stylist change.
  const slots = useQuery({
    queryKey: ["availability", shopId, selected, date, staff],
    queryFn: () => api.slots(shopId, selected, date, staff),
    enabled: step === "slot" && !!services.length,
    staleTime: 0,
  });
  if (!state)
    return (
      <div className="booking-layout">
        <div className="skeleton-card" />
      </div>
    );
  if (!shop || shop.approval !== "APPROVED" || shop.operational !== "ACTIVE")
    return (
      <div className="booking-layout">
        <Empty
          title="Booking is unavailable"
          description="Only approved, active salons can accept appointments."
          action={
            <Button asChild>
              <Link to="/shops" search={{}}>
                Explore salons
              </Link>
            </Button>
          }
        />
      </div>
    );
  // The current choices, ready to be put in the next step's address.
  const nextSearch = { services: selected.join(","), ...(staff ? { staff } : {}), date, start };
  const user = currentUser(state);
  async function next() {
    if (step === "services") {
      if (!user) {
        await nav({
          to: "/login",
          search: {
            next: `/booking/${shopId}/services?services=${selected.join(",")}${staff ? `&staff=${staff}` : ""}`,
          },
        });
        return;
      }
      if (user.role !== "CUSTOMER") {
        await nav({ to: "/403" });
        return;
      }
      await nav({
        to: "/booking/$shopId/slot",
        params: { shopId: String(shopId) },
        search: nextSearch,
      });
    } else if (step === "slot")
      await nav({
        to: "/booking/$shopId/review",
        params: { shopId: String(shopId) },
        search: nextSearch,
      });
    else {
      try {
        await cmd.mutateAsync({
          kind: "book",
          shopId,
          serviceIds: selected,
          staffId: staff,
          startAt: start,
          intent,
        });
        await nav({ to: "/booking/confirmation/$bookingId", params: { bookingId: intent } });
      } catch {
        await nav({
          to: "/booking/$shopId/slot",
          params: { shopId: String(shopId) },
          search: { ...nextSearch, start: "" },
        });
      }
    }
  }
  return (
    <div className="booking-layout">
      <div className="breadcrumbs">
        <Link to="/shops/$shopId" params={{ shopId: String(shopId) }}>
          <ArrowLeft size={13} /> Back to salon
        </Link>
      </div>
      <div className="wizard-steps">
        {["services", "slot", "review"].map((x, i) => (
          <span key={x} className={step === x ? "active" : ""}>
            <b>{i + 1}</b>
            {["Services", "Date & time", "Review & book"][i]}
          </span>
        ))}
      </div>
      <div className="wizard-body">
        <main>
          <h1>
            {step === "services"
              ? "A little time for you"
              : step === "slot"
                ? "Find your perfect time"
                : "One last look"}
          </h1>
          <p className="intro">
            {step === "services"
              ? "Choose one or more services. One stylist will look after your full appointment."
              : step === "slot"
                ? "Available times are in India Standard Time."
                : "Your appointment is almost ready. No online payment needed."}
          </p>
          {/* ===== Step: Services ===== */}
          {step === "services" && (
            <div className="service-list">
              {shop.services
                .filter((x) => x.active)
                .map((v) => (
                  <div
                    className={`service-row ${selected.includes(v.id) ? "selected" : ""}`}
                    key={v.id}
                  >
                    <div>
                      <h3>{v.name}</h3>
                      <p>
                        {v.minutes} min · {v.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="service-price">{money(v.price)}</span>
                      <Button
                        variant={selected.includes(v.id) ? "default" : "outline"}
                        size="icon"
                        aria-label={`${selected.includes(v.id) ? "Remove" : "Add"} ${v.name}`}
                        onClick={() =>
                          setSelected((a) =>
                            a.includes(v.id) ? a.filter((x) => x !== v.id) : [...a, v.id],
                          )
                        }
                      >
                        {selected.includes(v.id) ? <Check /> : <Plus />}
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
          {/* ===== Step: Pick a time ===== */}
          {step === "slot" && (
            <>
              <h2 className="text-sm font-semibold mb-3">Who’s looking after you?</h2>
              <div className="tabs-row">
                <Button
                  variant={staff === null ? "default" : "outline"}
                  onClick={() => {
                    setStaff(null);
                    setStart("");
                  }}
                >
                  Any available
                </Button>
                {eligible.map((st) => (
                  <Button
                    key={st.id}
                    variant={staff === st.id ? "default" : "outline"}
                    onClick={() => {
                      setStaff(st.id);
                      setStart("");
                    }}
                  >
                    {st.name}
                  </Button>
                ))}
              </div>
              <div className="flex justify-between gap-3 items-center">
                <h2 className="text-sm font-semibold">Choose a day</h2>
                <input
                  aria-label="Appointment date"
                  className="form-input max-w-40"
                  type="date"
                  min={nextDate(0)}
                  max={nextDate(shop.window - 1)}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setStart("");
                  }}
                />
              </div>
              <div className="date-strip">
                {Array.from({ length: 7 }, (_, i) => nextDate(i)).map((d) => (
                  <Button
                    className="date-button"
                    key={d}
                    variant={date === d ? "default" : "outline"}
                    onClick={() => {
                      setDate(d);
                      setStart("");
                    }}
                  >
                    <span>
                      {new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", {
                        weekday: "short",
                      })}
                    </span>
                    <strong>{d.split("-")[2]}</strong>
                  </Button>
                ))}
              </div>
              {slots.isPending ? (
                <p className="notice-box">Finding available times…</p>
              ) : slots.error ? (
                <ErrorState error={slots.error} retry={() => void slots.refetch()} />
              ) : !slots.data?.length ? (
                <Empty
                  title="No time slots available"
                  description="Try another day, a different stylist, or fewer services."
                />
              ) : (
                ["Morning", "Afternoon", "Evening"].map((group, i) => {
                  const rows = slots.data.filter((v) => {
                    const h = Number(
                      new Intl.DateTimeFormat("en-US", {
                        timeZone: "Asia/Kolkata",
                        hour: "2-digit",
                        hourCycle: "h23",
                      }).format(new Date(v.startAt)),
                    );
                    return i === 0 ? h < 12 : i === 1 ? h >= 12 && h < 17 : h >= 17;
                  });
                  return rows.length ? (
                    <div key={group} className="slot-group">
                      <h3>{group}</h3>
                      <div className="slot-grid">
                        {rows.map((v) => (
                          <Button
                            key={v.startAt}
                            variant={start === v.startAt ? "default" : "outline"}
                            onClick={() => setStart(v.startAt)}
                          >
                            {formatTime(v.startAt)}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })
              )}
            </>
          )}
          {/* ===== Step: Review and confirm ===== */}
          {step === "review" && (
            <>
              <div className="record-row">
                <div>
                  <h3>{shop.name}</h3>
                  <p>{shop.address}</p>
                  <p className="mt-3">
                    {start ? formatDate(start) : "No date selected"} ·{" "}
                    {start ? formatTime(start) : "Choose a time"}
                  </p>
                  <p>
                    {staff ? eligible.find((x) => x.id === staff)?.name : "Any available stylist"}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link
                    to="/booking/$shopId/slot"
                    params={{ shopId: String(shopId) }}
                    search={nextSearch}
                  >
                    Edit time
                  </Link>
                </Button>
              </div>
              <div className="notice-box mt-5">
                {shop.autoConfirm
                  ? "This salon confirms available appointments automatically."
                  : "This salon reviews requests. Your time is held for up to 15 minutes while approval is pending."}{" "}
                No money is collected online.
              </div>
              <label className="filter-option mt-5">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                I acknowledge the demo cancellation policy and pay-at-shop terms.
              </label>
            </>
          )}
          {selected.length > 0 && !eligible.length && (
            <p className="notice-box mt-4">
              No single stylist can provide all these services. Please change your selection.
            </p>
          )}
        </main>
        <aside className="booking-summary">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-16 h-16 rounded overflow-hidden shrink-0">
              <Photo shop={shop} />
            </div>
            <div>
              <h3 className="text-sm font-semibold">{shop.name}</h3>
              <p className="text-xs text-muted-foreground mt-1">{shop.area}</p>
            </div>
          </div>
          <h2>Your appointment</h2>
          {services.map((v) => (
            <div className="summary-line" key={v.id}>
              <span>{v.name}</span>
              <span>{money(v.price)}</span>
            </div>
          ))}
          <div className="summary-line">
            <span>Duration</span>
            <span>{services.reduce((a, v) => a + v.minutes, 0)} min</span>
          </div>
          {start && (
            <div className="summary-line">
              <span>{formatDate(start)}</span>
              <span>{formatTime(start)}</span>
            </div>
          )}
          <div className="summary-line summary-total">
            <span>Total</span>
            <span>{money(services.reduce((a, v) => a + v.price, 0))}</span>
          </div>
          <Button
            className="w-full mt-5"
            onClick={() => void next()}
            disabled={
              cmd.isPending ||
              !services.length ||
              !eligible.length ||
              (step === "slot" && !start) ||
              (step === "review" && (!consent || !start))
            }
          >
            {cmd.isPending ? "Submitting…" : step === "review" ? "Confirm appointment" : "Continue"}
            <ArrowRight />
          </Button>
          <div className="summary-note">
            <Clock size={14} />
            <span>
              Pay at shop · All prices in INR.
              <br />
              Your final total is stored with the booking.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

// The 'you are booked' page with the check-in code.
export function Confirmation({ id }: { id: string }) {
  // The current data; the screen re-draws whenever it changes.
  const s = useStore();
  const u = s ? currentUser(s) : null;
  const b = s?.bookings.find((x) => x.id === id && x.customerId === u?.id);
  const shop = s?.shops.find((x) => x.id === b?.shopId);
  if (!b || !shop)
    return (
      <div className="booking-layout">
        <Empty
          title="Appointment not found"
          description="Sign in with the customer who made this appointment."
        />
      </div>
    );
  return (
    <div className="booking-layout max-w-xl">
      <div className="eyebrow">A little time, reserved</div>
      <h1 className="text-3xl font-semibold mb-4">
        {b.status === "AWAITING_APPROVAL"
          ? "Your request is with the salon"
          : "You’re on the calendar"}
      </h1>
      <StatusBadge value={b.status} />
      <div className="workspace-section">
        <h2 className="data-title">{shop.name}</h2>
        <p className="text-sm text-muted-foreground">{shop.address}</p>
        <div className="summary-line mt-5">
          <span>When</span>
          <strong>
            {formatDate(b.startAt)} · {formatTime(b.startAt)}
          </strong>
        </div>
        {b.services.map((v) => (
          <div className="summary-line" key={v.id}>
            <span>{v.name}</span>
            <span>{money(v.price)}</span>
          </div>
        ))}
        <div className="summary-line summary-total">
          <span>Pay at shop</span>
          <span>{money(b.total)}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          Reference BB-{b.id.slice(0, 8).toUpperCase()}
        </p>
        {b.status === "CONFIRMED" && (
          <div className="notice-box mt-4">
            Your check-in code<div className="checkin-code">{b.code}</div>Show this at the salon.
            This is an appointment summary, not a paid invoice.
          </div>
        )}
        <div className="flex gap-3 mt-6">
          <Button asChild>
            <Link to="/account/bookings/$bookingId" params={{ bookingId: id }}>
              View appointment
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/shops" search={{}}>
              Back to explore
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
