// The customer's area: appointments, profile, notifications and support.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Field, Empty, StatusBadge, Confirm } from "@/components/shared/ui";
import { useStore, useCommand } from "@/lib/api/hooks";
import { currentUser, terminal } from "@/mocks/engine";
import { formatDate } from "@/config/brand";
import { Workspace } from "./layout";
import { visibleBookings, BookingRow } from "./appointment";

// All four customer screens; `view` picks which one is showing.
export function Account({ view }) {
  const s = useStore();
  const cmd = useCommand();

  const [tab, setTab] = useState("Upcoming");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [prefs, setPrefs] = useState(null);
  const [saved, setSaved] = useState(false);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Appointment");
  const [description, setDescription] = useState("");
  const [related, setRelated] = useState("");

  const u = s ? currentUser(s) : null;
  if (!s || !u) return null;

  const titles = {
    bookings: "Your appointments",
    profile: "A little about you",
    notifications: "Your notifications",
    support: "How can we help?",
  };

  const allBookings = visibleBookings(s);
  const tabCounts = {
    Upcoming: allBookings.filter((x) => !terminal.includes(x.status)).length,
    Past: allBookings.filter((x) => x.status === "COMPLETED").length,
    Cancelled: allBookings.filter((x) =>
      ["CANCELLED", "REJECTED", "NO_SHOW", "EXPIRED"].includes(x.status),
    ).length,
  };

  const records = allBookings.filter((x) =>
    tab === "Upcoming"
      ? !terminal.includes(x.status)
      : tab === "Cancelled"
        ? ["CANCELLED", "REJECTED", "NO_SHOW", "EXPIRED"].includes(x.status)
        : x.status === "COMPLETED",
  );

  return (
    <Workspace>
      <div className="workspace-header">
        <div>
          <div className="eyebrow">Your time, well spent</div>
          <h1>{titles[view]}</h1>
          <p>
            {view === "bookings"
              ? "Your next fresh start and your past visits."
              : view === "support"
                ? "Send a support ticket and track its resolution here."
                : "Keep everything just the way you like it."}
          </p>
        </div>
        {view === "bookings" && (
          <Button asChild>
            <Link to="/shops">Find a salon</Link>
          </Button>
        )}
      </div>
      {/* ===== Screen: Appointments ===== */}
      {view === "bookings" && (
        <>
          <div className="tabs-row">
            {["Upcoming", "Past", "Cancelled"].map((v) => (
              <Button key={v} variant={tab === v ? "default" : "outline"} onClick={() => setTab(v)}>
                {v} ({tabCounts[v]})
              </Button>
            ))}
          </div>
          {records.length ? (
            records.map((b) => <BookingRow booking={b} state={s} key={b.id} />)
          ) : (
            <Empty
              title={tab === "Upcoming" ? "Your calendar is open" : "No appointments in this view"}
              description="Find a salon and reserve a little time for yourself."
              action={
                <Button asChild variant="outline">
                  <Link to="/shops">Explore salons</Link>
                </Button>
              }
            />
          )}
        </>
      )}
      {/* ===== Screen: Profile ===== */}
      {view === "profile" && (
        <div className="two-col">
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await cmd.mutateAsync({
                  kind: "profile",
                  name: name || u.name,
                  phone: phone || u.phone,
                  preferences: prefs ?? u.preferences,
                });
                setSaved(true);
              } catch {
                /* Error toast. */
              }
            }}
          >
            <Field label="Full name">
              <input
                className="form-input"
                required
                value={name || u.name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Email address">
              <input className="form-input" disabled value={u.email} />
            </Field>
            <Field
              label="Optional phone"
              hint="Unverified. No SMS or phone verification is provided."
            >
              <input
                className="form-input"
                type="tel"
                value={phone || u.phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
            <label className="filter-option">
              <input
                type="checkbox"
                checked={prefs ?? u.preferences}
                onChange={(e) => setPrefs(e.target.checked)}
              />
              Appointment notifications
            </label>
            <Button disabled={cmd.isPending}>Save profile</Button>
            {saved && (
              <p className="notice-box" role="status">
                Your profile has been saved.
              </p>
            )}
            <Confirm
              title="Request account deletion?"
              description="A deletion request will be recorded as a support ticket. Your account is not deleted immediately."
              onConfirm={(reason) =>
                cmd.mutateAsync({
                  kind: "ticket",
                  category: "Account",
                  subject: "Account deletion request",
                  description: reason,
                })
              }
            >
              Request account deletion
            </Confirm>
          </form>
          <form
            className="form-grid self-start"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await cmd.mutateAsync({ kind: "password", current, password });
                setCurrent("");
                setPassword("");
                setSaved(true);
              } catch {
                /* Error toast. */
              }
            }}
          >
            <h2 className="data-title">Change password</h2>
            <Field label="Current password">
              <input
                className="form-input"
                type="password"
                required
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </Field>
            <Field label="New password">
              <input
                className="form-input"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Button variant="outline" disabled={cmd.isPending}>
              Update password
            </Button>
          </form>
        </div>
      )}
      {/* ===== Screen: Notifications ===== */}
      {view === "notifications" && (
        <>
          <div className="flex justify-between mb-5 text-sm">
            <span>{s.notices.filter((n) => n.userId === u.id && !n.read).length} unread</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => cmd.mutate({ kind: "readNotice", id: "all" })}
            >
              Mark all read
            </Button>
          </div>
          <div className="record-list">
            {s.notices
              .filter((n) => n.userId === u.id)
              .map((n) => (
                <div className="record-row" key={n.id}>
                  <div>
                    <h3>{n.text}</h3>
                    <p>
                      {formatDate(n.date)} · {n.read ? "Read" : "Unread"}
                    </p>
                  </div>
                  <div className="record-actions">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={n.read}
                      onClick={() => cmd.mutate({ kind: "readNotice", id: n.id })}
                    >
                      Mark read
                    </Button>
                    <Button asChild variant="link">
                      <Link to={`/account/bookings/${n.bookingId}`}>View booking</Link>
                    </Button>
                  </div>
                </div>
              ))}
          </div>
          {!s.notices.some((n) => n.userId === u.id) && (
            <Empty
              title="All quiet for now"
              description="Your appointment updates will appear here."
            />
          )}
        </>
      )}
      {/* ===== Screen: Support ===== */}
      {view === "support" && (
        <div className="two-col">
          <form
            className="form-grid self-start"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await cmd.mutateAsync({
                  kind: "ticket",
                  subject,
                  category,
                  description,
                  ...(related ? { bookingId: related } : {}),
                });
                setSubject("");
                setDescription("");
                setRelated("");
              } catch {
                /* Error toast. */
              }
            }}
          >
            <Field label="Category">
              <select
                className="form-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {["Appointment", "Account", "Salon", "Review report", "Other"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            {allBookings.length > 0 && (
              <Field label="Related appointment (optional)">
                <select
                  className="form-input"
                  value={related}
                  onChange={(e) => setRelated(e.target.value)}
                >
                  <option value="">None</option>
                  {allBookings.slice(0, 30).map((b) => (
                    <option key={b.id} value={b.id}>
                      {s.shops.find((x) => x.id === b.shopId)?.name} · {formatDate(b.startAt)} ·{" "}
                      {b.customerName}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Subject">
              <input
                className="form-input"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </Field>
            <Field label="Tell us what happened">
              <textarea
                className="form-input"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Button disabled={cmd.isPending}>Create ticket</Button>
          </form>
          <section>
            <h2 className="data-title">Your ticket history</h2>
            <div className="record-list">
              {s.tickets
                .filter((t) => t.userId === u.id)
                .map((t) => (
                  <div className="record-row" key={t.id}>
                    <div>
                      <h3>{t.subject}</h3>
                      <p>{t.description}</p>
                      <p className="mt-2">
                        {formatDate(t.date)} · {t.category}
                        {t.bookingId ? " · linked to an appointment" : ""}
                      </p>
                      {t.resolution && (
                        <p className="notice-box mt-3">Resolution: {t.resolution}</p>
                      )}
                    </div>
                    <StatusBadge value={t.status} />
                  </div>
                ))}
            </div>
            {!s.tickets.some((t) => t.userId === u.id) && (
              <Empty
                title="No support tickets"
                description="Your support requests will appear here."
              />
            )}
          </section>
        </div>
      )}
    </Workspace>
  );
}
