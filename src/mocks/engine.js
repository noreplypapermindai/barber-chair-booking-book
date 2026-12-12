// The rule book of the demo. Every change (booking, cancelling, approving...) goes through
// execute() below, which checks who is asking and whether the rules allow it.

import { nextDate, indiaDate, formatDate, formatTime } from "@/config/brand";

// An error with a short code plus a message that is safe to show to the user.
export class DomainError extends Error {
  constructor(code, message, fieldErrors = null) {
    super(message);
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.name = "DomainError";
  }
}

// Stops the current action with a message.
const fail = (message, code = "VALIDATION") => {
  throw new DomainError(code, message);
};

// True when time range a-b clashes with time range c-d.
export const overlap = (a, b, c, d) =>
  new Date(a).getTime() < new Date(d).getTime() && new Date(b).getTime() > new Date(c).getTime();

// Finished states: an appointment in one of these can no longer change.
export const terminal = ["CANCELLED", "REJECTED", "COMPLETED", "NO_SHOW", "EXPIRED"];

// Which status may follow which. Anything not listed is refused.
export const transitions = {
  AWAITING_APPROVAL: ["CONFIRMED", "REJECTED", "CANCELLED", "EXPIRED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["IN_SERVICE"],
  IN_SERVICE: ["COMPLETED"],
};

// The signed-in user, or null when nobody is signed in.
export function currentUser(s) {
  return s.users.find((u) => u.id === s.sessionId && u.active) ?? null;
}

// Makes sure the signed-in user owns this salon; otherwise stops.
export function assertOwner(s, shopId) {
  const u = currentUser(s);
  if (!u || u.role !== "OWNER" || !u.shopIds.includes(shopId)) {
    fail("This shop is not in your workspace.", "FORBIDDEN");
  }
}

// A salon's review count and average from its visible reviews.
export function rating(s, id) {
  const rows = s.reviews.filter((r) => r.shopId === id && !r.hidden);
  return {
    count: rows.length,
    average: rows.length ? rows.reduce((a, r) => a + r.rating, 0) / rows.length : null,
  };
}

// The public salon list: applies search, filters and sorting, then returns one page.
export function listShops(s, f = {}) {
  let rows = s.shops.filter((x) => x.approval === "APPROVED" && x.operational !== "SUSPENDED");
  const q = (f.q || "").toLowerCase();
  rows = rows.filter(
    (x) =>
      (!q ||
        [x.name, x.area, ...x.services.filter((v) => v.active).map((v) => v.name)].some((v) =>
          v.toLowerCase().includes(q),
        )) &&
      (!f.area || x.area === f.area) &&
      (!f.type || x.type === f.type) &&
      (!f.category || x.services.some((v) => v.active && v.category === f.category)) &&
      (!f.maxPrice || x.services.some((v) => v.active && v.price <= Number(f.maxPrice) * 100)) &&
      (!f.rating || (rating(s, x.id).average ?? 0) >= Number(f.rating)) &&
      (!f.open || isOpen(x)),
  );
  const min = (x) => {
    const prices = x.services.filter((v) => v.active).map((v) => v.price);
    return prices.length ? Math.min(...prices) : Infinity;
  };
  if (f.sort === "rating")
    rows.sort((a, b) => (rating(s, b.id).average ?? 0) - (rating(s, a.id).average ?? 0));
  if (f.sort === "price-low") rows.sort((a, b) => min(a) - min(b));
  if (f.sort === "price-high") rows.sort((a, b) => min(b) - min(a));
  const page = Number(f.page ?? 0);
  return {
    items: rows.slice(page * 12, (page + 1) * 12),
    page,
    size: 12,
    totalElements: rows.length,
    hasNext: (page + 1) * 12 < rows.length,
  };
}

// Day of the week for a date: 0 = Sunday ... 6 = Saturday.
export const weekday = (date) => new Date(`${date}T12:00:00+05:30`).getUTCDay();

// Seven identical open days, used when no weekly hours were saved.
export const defaultWeek = (start, end) =>
  Array.from({ length: 7 }, () => ({ open: true, start, end, breakStart: null, breakEnd: null }));

// The opening (or working) hours that apply on one particular date.
export function dayHours(x, date) {
  return (
    x.hours?.[weekday(date)] ?? {
      open: true,
      start: x.start,
      end: x.end,
      breakStart: null,
      breakEnd: null,
    }
  );
}

// Finds mistakes in a week of hours, such as closing before opening or a break outside the day.
const badWeek = (w) =>
  !!w &&
  (w.length !== 7 ||
    w.some(
      (d) =>
        d.open &&
        (d.start >= d.end ||
          (d.breakStart === null) !== (d.breakEnd === null) ||
          (d.breakStart !== null &&
            d.breakEnd !== null &&
            (d.breakStart >= d.breakEnd || d.breakStart < d.start || d.breakEnd > d.end))),
    ));

// A day's hours as text, e.g. "9:00 – 20:00 · break 13:00–14:00" or "Closed".
export const describeDay = (d) =>
  !d || !d.open
    ? "Closed"
    : `${d.start}:00 – ${d.end}:00${d.breakStart !== null && d.breakEnd !== null ? ` · break ${d.breakStart}:00–${d.breakEnd}:00` : ""}`;

// Formats a whole hour (0-24) into friendly 12-hour text such as "9:00 am".
const formatHour = (hour) => {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h >= 12 ? "pm" : "am";
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:00 ${suffix}`;
};

// Is this salon open right now?
export function isOpen(shop, now = new Date()) {
  const today = dayHours(shop, indiaDate(now));
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
  return (
    shop.operational === "ACTIVE" &&
    today.open &&
    hour >= today.start &&
    hour < today.end &&
    !(
      today.breakStart !== null &&
      today.breakEnd !== null &&
      hour >= today.breakStart &&
      hour < today.breakEnd
    )
  );
}

// Dynamic status summary for UI badges & salon cards (e.g. "Open now · closes 9:00 pm").
export function shopOpenSummary(shop, now = new Date()) {
  if (shop.operational === "PAUSED") return { badge: "Paused", detail: "Bookings paused" };
  if (shop.operational === "SUSPENDED") return { badge: "Suspended", detail: "Unavailable" };
  const today = dayHours(shop, indiaDate(now));
  if (!today.open) return { badge: "Closed now", detail: "Closed today" };

  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );

  if (
    today.breakStart !== null &&
    today.breakEnd !== null &&
    hour >= today.breakStart &&
    hour < today.breakEnd
  ) {
    return { badge: "Closed now", detail: `Break until ${formatHour(today.breakEnd)}` };
  }

  if (hour >= today.start && hour < today.end) {
    return { badge: "Open now", detail: `Closes ${formatHour(today.end)}` };
  }

  if (hour < today.start) {
    return { badge: "Closed now", detail: `Opens ${formatHour(today.start)}` };
  }

  return { badge: "Closed now", detail: "Closed for today" };
}

// The heart of booking: every free start time on a date for the chosen services.
// A time is offered only when at least one suitable staff member is working and not already busy.
export function availability(
  s,
  shopId,
  serviceIds,
  date,
  staffId = null,
  now = new Date(),
  ignoreBooking = "",
) {
  const shop = s.shops.find((x) => x.id === shopId);
  if (!shop || shop.approval !== "APPROVED" || shop.operational !== "ACTIVE" || !serviceIds.length)
    return [];
  const selected = shop.services.filter((x) => x.active && serviceIds.includes(x.id));
  if (selected.length !== new Set(serviceIds).size) return [];
  if (date < indiaDate(now) || date > nextDate(shop.window - 1)) return [];
  // Total length of the chosen services, in minutes.
  const duration = selected.reduce((a, v) => a + v.minutes, 0);
  // Staff who are active and can do every chosen service.
  const eligible = s.staff.filter(
    (x) =>
      x.shopId === shopId &&
      x.active &&
      (!staffId || x.id === staffId) &&
      selected.every((v) => x.serviceIds.includes(v.id)),
  );
  const slots = [];
  const open = dayHours(shop, date);
  if (!open.open) return [];
  const onBreak = (d, m) =>
    d.breakStart !== null &&
    d.breakEnd !== null &&
    m < d.breakEnd * 60 &&
    m + duration > d.breakStart * 60;
  // Try a start time every 15 minutes from opening until the services no longer fit.
  for (let m = open.start * 60; m + duration <= open.end * 60; m += 15) {
    if (onBreak(open, m)) continue;
    const startAt = `${date}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00+05:30`;
    // Skip times that are too soon (the salon's minimum notice).
    if (new Date(startAt).getTime() < now.getTime() + shop.notice * 60000) continue;
    const endAt = new Date(new Date(startAt).getTime() + duration * 60000).toISOString();
    // The staff member stays busy a little longer for the salon's clean-up buffer.
    const occupiedEnd = new Date(new Date(endAt).getTime() + shop.buffer * 60000).toISOString();
    const ids = eligible
      .filter((st) => {
        const h = dayHours(st, date);
        return (
          h.open && m >= h.start * 60 && m + duration + shop.buffer <= h.end * 60 && !onBreak(h, m)
        );
      })
      .filter(
        (st) =>
          !s.bookings.some(
            (b) =>
              b.id !== ignoreBooking &&
              b.staffId === st.id &&
              !terminal.includes(b.status) &&
              overlap(startAt, occupiedEnd, b.startAt, b.occupiedEnd),
          ) &&
          !s.blocks.some(
            (b) =>
              b.status === "APPROVED" &&
              b.shopId === shopId &&
              (!b.staffId || b.staffId === st.id) &&
              overlap(startAt, occupiedEnd, b.startAt, b.endAt),
          ),
      )
      .map((st) => st.id);
    if (ids.length) slots.push({ startAt, endAt, eligibleStaffIds: ids });
  }
  return slots;
}

// Finds a booking, but only if the signed-in user is allowed to see it.
function authorizedBooking(s, id) {
  const b = s.bookings.find((x) => x.id === id);
  const u = currentUser(s);
  if (!b) return fail("Appointment not found.", "NOT_FOUND");
  if (
    !u ||
    !(
      u.role === "ADMIN" ||
      (u.role === "CUSTOMER" && b.customerId === u.id) ||
      (u.role === "OWNER" && u.shopIds.includes(b.shopId)) ||
      (u.role === "STAFF" && b.staffId === u.staffId)
    )
  ) {
    return fail("You cannot access this appointment.", "FORBIDDEN");
  }
  return b;
}

// A fresh unique id.
const uid = () => crypto.randomUUID();

// Adds notifications about a booking for the people involved.
function notify(s, b, text) {
  const ids = [
    b.customerId,
    ...s.users
      .filter(
        (u) =>
          (u.role === "OWNER" && u.shopIds.includes(b.shopId)) ||
          (u.role === "STAFF" && u.staffId === b.staffId),
      )
      .map((u) => u.id),
  ];
  ids.forEach((userId) =>
    s.notices.unshift({
      id: uid(),
      userId,
      text,
      bookingId: b.id,
      read: false,
      date: new Date().toISOString(),
    }),
  );
}

// Marks unanswered booking requests as expired once their time has come.
function expiration(s) {
  const now = Date.now();
  s.bookings
    .filter(
      (b) =>
        b.status === "AWAITING_APPROVAL" &&
        now - new Date(b.history[0]?.split("|")[0] ?? "").getTime() > 15 * 60000,
    )
    .forEach((b) => {
      b.status = "EXPIRED";
      b.history.push(`${new Date().toISOString()}|Approval window expired`);
      notify(s, b, "Appointment request expired. Please choose a new time.");
    });
}

// Runs one command. It works on a copy of the data and returns the changed copy,
// or throws a DomainError when the action is not allowed.
export function execute(input, c) {
  const s = structuredClone(input);
  expiration(s);
  const u = currentUser(s);
  const timestamp = new Date().toISOString();

  // --- Actions that work without being signed in ---
  if (c.kind === "login") {
    const user = s.users.find(
      (x) =>
        x.email.toLowerCase() === c.email.toLowerCase() && x.password === c.password && x.active,
    );
    if (!user) fail("Email or password is incorrect.");
    s.sessionId = user?.id ?? null;
    return s;
  }

  if (c.kind === "demoLogin") {
    const user = s.users.find((x) => x.role === c.role && x.active);
    s.sessionId = user?.id ?? null;
    return s;
  }

  if (c.kind === "logout") {
    s.sessionId = null;
    return s;
  }

  if (c.kind === "register") {
    if (s.users.some((x) => x.email === c.email)) fail("This demo email is already registered.");
    if (c.password.length < 8) fail("Use at least 8 characters.");
    s.users.push({
      id: Math.max(...s.users.map((x) => x.id)) + 1,
      name: c.name,
      email: c.email,
      password: c.password,
      role: c.role,
      shopIds: [],
      staffId: null,
      active: true,
      phone: "",
      preferences: true,
    });
    return s;
  }

  if (c.kind === "resetPassword") {
    if (c.password.length < 8) fail("Use at least 8 characters.");
    const user = s.users.find((x) => x.email.toLowerCase() === c.email.toLowerCase());
    if (user) user.password = c.password;
    return s;
  }

  if (!u) return fail("Sign in to continue.", "UNAUTHORIZED");

  // --- Actions that need a signed-in user ---
  switch (c.kind) {
    case "book": {
      const shop = s.shops.find((x) => x.id === c.shopId);
      if (!shop) fail("Salon not found.");
      if (c.walkIn !== undefined) assertOwner(s, c.shopId);
      else if (u.role !== "CUSTOMER") fail("Use a customer account to book.", "FORBIDDEN");
      const old = s.bookings.find((x) => x.id === c.intent);
      if (old) return s;
      const slot = availability(
        s,
        c.shopId,
        c.serviceIds,
        indiaDate(new Date(c.startAt)),
        c.staffId,
      ).find((x) => new Date(x.startAt).getTime() === new Date(c.startAt).getTime());
      if (!slot)
        return fail("That time is no longer available. Please choose another slot.", "CONFLICT");
      const staffId = slot.eligibleStaffIds[0];
      if (staffId === undefined || !shop) return fail("No eligible team member.");
      const services = shop.services.filter((x) => c.serviceIds.includes(x.id));
      const b = {
        id: c.intent,
        customerId: c.walkIn !== undefined ? 0 : u.id,
        customerName: c.walkIn !== undefined ? c.walkIn || "Walk-in guest" : u.name,
        shopId: shop.id,
        staffId,
        services: structuredClone(services),
        startAt: slot.startAt,
        endAt: slot.endAt,
        occupiedEnd: new Date(new Date(slot.endAt).getTime() + shop.buffer * 60000).toISOString(),
        total: services.reduce((a, x) => a + x.price, 0),
        status: c.walkIn !== undefined || shop.autoConfirm ? "CONFIRMED" : "AWAITING_APPROVAL",
        code: String(Math.floor(1000 + Math.random() * 9000)),
        source: c.walkIn !== undefined ? "WALK_IN" : "ONLINE",
        history: [`${timestamp}|Appointment ${shop.autoConfirm ? "confirmed" : "requested"}`],
        reschedules: 0,
        reviewed: false,
      };
      s.bookings.unshift(b);
      notify(
        s,
        b,
        `Appointment ${b.status === "CONFIRMED" ? "confirmed" : "requested"} at ${shop.name}`,
      );
      break;
    }

    case "transition": {
      const b = authorizedBooking(s, c.bookingId);
      if (!(transitions[b.status] ?? []).includes(c.status))
        fail("This status change is not allowed.", "INVALID_TRANSITION");
      if (u.role === "ADMIN") fail("Admin appointments are read-only.", "FORBIDDEN");
      if (u.role === "CUSTOMER" && c.status !== "CANCELLED")
        fail("This action belongs to the salon team.", "FORBIDDEN");
      if (
        u.role === "STAFF" &&
        ["CONFIRMED", "REJECTED", "CANCELLED", "EXPIRED"].includes(c.status)
      )
        fail("Only an owner can do this.", "FORBIDDEN");
      if (["CANCELLED", "REJECTED", "NO_SHOW"].includes(c.status) && !c.reason?.trim())
        fail("Please give a reason.");
      if (c.status === "CHECKED_IN" && c.code !== b.code) fail("The check-in code is incorrect.");
      if (c.status === "NO_SHOW" && Date.now() < new Date(b.startAt).getTime() + 15 * 60000)
        fail("No-show is available after the 15-minute grace period.");
      b.status = c.status;
      b.history.push(
        `${timestamp}|${c.status.replaceAll("_", " ")}${c.reason ? ": " + c.reason : ""}`,
      );
      notify(s, b, `Appointment ${c.status.toLowerCase().replaceAll("_", " ")}`);
      break;
    }

    case "reschedule": {
      const b = authorizedBooking(s, c.bookingId);
      if (u.role !== "CUSTOMER") fail("Only the customer can reschedule.");
      if (
        !["CONFIRMED", "AWAITING_APPROVAL"].includes(b.status) ||
        b.reschedules >= 1 ||
        new Date(b.startAt).getTime() - Date.now() < 3 * 3600000
      )
        fail("Rescheduling is allowed once, at least 3 hours before the appointment.");
      const slot = availability(
        s,
        b.shopId,
        b.services.map((x) => x.id),
        indiaDate(new Date(c.startAt)),
        c.staffId,
        new Date(),
        b.id,
      ).find((x) => new Date(x.startAt).getTime() === new Date(c.startAt).getTime());
      if (!slot) fail("New time unavailable. Your original appointment is unchanged.", "CONFLICT");
      const shop = s.shops.find((x) => x.id === b.shopId);
      const staffId = slot?.eligibleStaffIds[0];
      if (!slot || !shop || staffId === undefined) fail("No eligible staff.");
      else {
        b.staffId = staffId;
        b.startAt = slot.startAt;
        b.endAt = new Date(
          new Date(slot.startAt).getTime() + b.services.reduce((a, x) => a + x.minutes, 0) * 60000,
        ).toISOString();
        b.occupiedEnd = new Date(new Date(b.endAt).getTime() + shop.buffer * 60000).toISOString();
        b.reschedules++;
        b.history.push(
          `${timestamp}|Rescheduled to ${formatDate(b.startAt)} ${formatTime(b.startAt)}`,
        );
        notify(s, b, "Appointment rescheduled");
      }
      break;
    }

    case "reassign": {
      const b = authorizedBooking(s, c.bookingId);
      assertOwner(s, b.shopId);
      if (terminal.includes(b.status)) fail("Finished appointments cannot be reassigned.");
      const slot = availability(
        s,
        b.shopId,
        b.services.map((x) => x.id),
        indiaDate(new Date(b.startAt)),
        c.staffId,
        new Date(),
        b.id,
      ).find((x) => new Date(x.startAt).getTime() === new Date(b.startAt).getTime());
      if (!slot) fail("This team member is not available for all services at that time.");
      b.staffId = c.staffId;
      b.history.push(`${timestamp}|Staff reassigned`);
      break;
    }

    case "review": {
      const b = authorizedBooking(s, c.bookingId);
      if (u.role !== "CUSTOMER" || b.customerId !== u.id || b.status !== "COMPLETED" || b.reviewed)
        fail("Review is available once for your completed appointment.");
      if (c.rating < 1 || c.rating > 5 || !c.text.trim())
        fail("Choose a rating and write your review.");
      s.reviews.unshift({
        id: uid(),
        bookingId: b.id,
        shopId: b.shopId,
        customerName: u.name,
        rating: c.rating,
        text: c.text,
        date: timestamp,
        hidden: false,
      });
      b.reviewed = true;
      break;
    }

    case "shopDecision": {
      const shop = s.shops.find((x) => x.id === c.shopId);
      if (!shop) fail("Salon not found.");
      if (!shop) break;
      if (u.role !== "ADMIN") {
        assertOwner(s, c.shopId);
        if (c.approval && c.approval !== "PENDING")
          fail("Only an administrator can decide an application.");
        if (c.operational === "SUSPENDED") fail("Only administrators can suspend a salon.");
      }
      if (
        ((c.approval && ["REJECTED", "CHANGES_REQUESTED"].includes(c.approval)) ||
          c.operational === "SUSPENDED") &&
        !c.reason.trim()
      )
        fail("A reason is required.");
      if (c.approval) shop.approval = c.approval;
      if (c.operational) shop.operational = c.operational;
      shop.reason = c.reason;
      shop.history.push(`${timestamp}|${c.approval ?? c.operational}: ${c.reason}`);
      s.audit.unshift(`${shop.name}: ${c.approval ?? c.operational} — ${u.name}`);
      break;
    }

    case "saveShop": {
      if (u.role !== "OWNER") fail("Only an owner can edit a salon.");
      const old = s.shops.find((x) => x.id === c.shop.id);
      if (old) assertOwner(s, old.id);
      if (
        c.shop.start >= c.shop.end ||
        c.shop.window < 1 ||
        c.shop.window > 15 ||
        c.shop.notice < 15 ||
        c.shop.buffer < 0 ||
        badWeek(c.shop.hours)
      )
        fail("Check hours, booking window (1–15 days), notice (at least 15 minutes) and buffer.");
      const value = { ...c.shop, ownerId: u.id };
      if (old) s.shops = s.shops.map((x) => (x.id === value.id ? value : x));
      else {
        s.shops.push(value);
        u.shopIds.push(value.id);
      }
      break;
    }

    case "saveService": {
      assertOwner(s, c.shopId);
      const shop = s.shops.find((x) => x.id === c.shopId);
      if (c.service.price <= 0 || c.service.minutes <= 0)
        fail("Price and duration must be positive.");
      if (shop) {
        const found = shop.services.some((x) => x.id === c.service.id);
        shop.services = found
          ? shop.services.map((x) => (x.id === c.service.id ? c.service : x))
          : [...shop.services, c.service];
      }
      break;
    }

    case "saveStaff": {
      assertOwner(s, c.staff.shopId);
      const shop = s.shops.find((x) => x.id === c.staff.shopId);
      if (
        !shop ||
        c.staff.start < shop.start ||
        c.staff.end > shop.end ||
        c.staff.start >= c.staff.end
      )
        fail("Staff hours must fit inside salon hours.");
      if (badWeek(c.staff.hours))
        fail("Check each working day: start before end, and breaks inside working hours.");
      if (c.staff.email && !s.users.some((x) => x.staffId === c.staff.id)) {
        if (s.users.some((x) => x.email.toLowerCase() === c.staff.email?.toLowerCase()))
          fail("This demo email is already registered.");
        s.users.push({
          id: Math.max(...s.users.map((x) => x.id)) + 1,
          name: c.staff.name,
          email: c.staff.email,
          password: "Demo123!",
          role: "STAFF",
          shopIds: [c.staff.shopId],
          staffId: c.staff.id,
          active: true,
          phone: "",
          preferences: true,
        });
        s.audit.unshift(`Simulated staff invitation: ${c.staff.name}`);
      }
      s.staff = s.staff.some((x) => x.id === c.staff.id)
        ? s.staff.map((x) => (x.id === c.staff.id ? c.staff : x))
        : [...s.staff, c.staff];
      break;
    }

    case "block": {
      const b = c.block;
      if (u.role === "STAFF") {
        if (b.staffId !== u.staffId || !u.shopIds.includes(b.shopId))
          fail("You can only request your own leave.");
        b.status = "PENDING";
      } else assertOwner(s, b.shopId);
      if (new Date(b.startAt) >= new Date(b.endAt)) fail("End must be after start.");
      const conflicts = s.bookings.filter(
        (x) =>
          x.shopId === b.shopId &&
          (!b.staffId || b.staffId === x.staffId) &&
          !terminal.includes(x.status) &&
          overlap(b.startAt, b.endAt, x.startAt, x.occupiedEnd),
      );
      if (b.status === "APPROVED" && conflicts.length)
        fail(
          `${conflicts.length} appointment conflict(s). Resolve these before applying the block.`,
          "CONFLICT",
        );
      if (!b.reason.trim()) fail("Give a reason for this block.");
      const old = s.blocks.find((x) => x.id === b.id);
      if (old) {
        if (u.role !== "OWNER" || old.shopId !== b.shopId)
          fail("Only the owner can edit this block.", "FORBIDDEN");
        s.blocks = s.blocks.map((x) => (x.id === b.id ? b : x));
      } else s.blocks.push(b);
      break;
    }

    case "removeBlock": {
      const b = s.blocks.find((x) => x.id === c.id);
      if (!b) break;
      if (u.role === "STAFF") {
        if (b.staffId !== u.staffId || b.status !== "PENDING")
          fail("You can only withdraw your own pending request.", "FORBIDDEN");
      } else assertOwner(s, b.shopId);
      s.blocks = s.blocks.filter((x) => x.id !== c.id);
      break;
    }

    case "blockDecision": {
      const b = s.blocks.find((x) => x.id === c.id);
      if (!b) break;
      assertOwner(s, b.shopId);
      if (
        c.status === "APPROVED" &&
        s.bookings.some(
          (x) =>
            x.shopId === b.shopId &&
            (!b.staffId || b.staffId === x.staffId) &&
            !terminal.includes(x.status) &&
            overlap(b.startAt, b.endAt, x.startAt, x.occupiedEnd),
        )
      )
        fail("Resolve appointment conflicts before approving leave.");
      b.status = c.status;
      break;
    }

    case "profile":
      u.name = c.name;
      u.phone = c.phone;
      u.preferences = c.preferences;
      break;

    case "password":
      if (c.current !== u.password) fail("Current demo password is incorrect.");
      if (c.password.length < 8) fail("Use at least 8 characters.");
      u.password = c.password;
      break;

    case "readNotice":
      s.notices
        .filter((n) => n.userId === u.id && (c.id === "all" || n.id === c.id))
        .forEach((n) => (n.read = true));
      break;

    case "ticket":
      if (!c.subject.trim() || !c.description.trim()) fail("Enter a subject and description.");
      if (c.bookingId) authorizedBooking(s, c.bookingId);
      s.tickets.unshift({
        id: uid(),
        userId: u.id,
        subject: c.subject,
        category: c.category,
        description: c.description,
        status: "OPEN",
        resolution: "",
        date: timestamp,
        ...(c.bookingId ? { bookingId: c.bookingId } : {}),
      });
      break;

    case "resolveTicket": {
      if (u.role !== "ADMIN") fail("Only an administrator can resolve tickets.");
      if (!c.resolution.trim()) fail("Add a resolution note.");
      const t = s.tickets.find((x) => x.id === c.id);
      if (t) {
        t.status = "RESOLVED";
        t.resolution = c.resolution;
      }
      break;
    }

    case "moderateReview": {
      if (u.role !== "ADMIN") fail("Only an administrator can moderate.");
      if (!c.reason.trim()) fail("Give a moderation reason.");
      const r = s.reviews.find((x) => x.id === c.id);
      if (r) r.hidden = true;
      s.audit.unshift(`Review moderated: ${c.reason}`);
      break;
    }

    case "userStatus": {
      if (u.role !== "ADMIN" || u.id === c.id)
        fail("This action is not permitted; you cannot suspend yourself.");
      if (!c.reason.trim()) fail("Give a reason.");
      const target = s.users.find((x) => x.id === c.id);
      if (target) target.active = c.active;
      s.audit.unshift(`User ${c.id}: ${c.active ? "reactivated" : "suspended"} — ${c.reason}`);
      break;
    }

    default:
      break;
  }
  return s;
}
