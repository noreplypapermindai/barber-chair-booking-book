// Larger pieces used by the owner's area: weekly hours editor, photo gallery editor and the bookings chart.

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Trash2, Upload } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { shopImages } from "@/components/shared/ui";
import { defaultWeek, terminal } from "@/mocks/engine";
export { describeDay } from "@/mocks/engine";
import { indiaDate, nextDate } from "@/config/brand";
import type { Booking, DayHours, Shop } from "@/lib/api/contracts";

// Day names, with Sunday first to match how hours are stored.
export const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
// The order days are shown in: Monday first, Sunday last.
const order = [1, 2, 3, 4, 5, 6, 0];
/** Outer envelope of a week: earliest start and latest end across open days. */
export function envelope(week: DayHours[], fallback: { start: number; end: number }) {
  const open = week.filter((d) => d.open);
  return open.length
    ? { start: Math.min(...open.map((d) => d.start)), end: Math.max(...open.map((d) => d.end)) }
    : fallback;
}

// The seven-row table for opening hours and a daily break.
export function WeekHoursEditor({
  value,
  base,
  onChange,
  label,
}: {
  value: DayHours[] | undefined;
  base: { start: number; end: number };
  onChange: (week: DayHours[]) => void;
  label: string;
}) {
  const week = value?.length === 7 ? value : defaultWeek(base.start, base.end);
  const set = (index: number, patch: Partial<DayHours>) =>
    onChange(week.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  const num = (v: string) => (v === "" ? null : Number(v));
  return (
    <fieldset className="week-editor">
      <legend>{label}</legend>
      <div className="week-row week-head" aria-hidden>
        <span>Day</span>
        <span>Opens</span>
        <span>Closes</span>
        <span>Break from</span>
        <span>Break to</span>
        <span />
      </div>
      {order.map((i) => {
        const d = week[i];
        if (!d) return null;
        const name = dayNames[i] ?? "";
        return (
          <div className="week-row" key={i}>
            <label className="filter-option week-day">
              <input
                type="checkbox"
                checked={d.open}
                onChange={(e) => set(i, { open: e.target.checked })}
              />
              {name}
            </label>
            {d.open ? (
              <>
                <input
                  className="form-input"
                  type="number"
                  min={0}
                  max={23}
                  aria-label={`${name} start hour`}
                  value={d.start}
                  onChange={(e) => set(i, { start: Number(e.target.value) })}
                />
                <input
                  className="form-input"
                  type="number"
                  min={1}
                  max={24}
                  aria-label={`${name} end hour`}
                  value={d.end}
                  onChange={(e) => set(i, { end: Number(e.target.value) })}
                />
                <input
                  className="form-input"
                  type="number"
                  min={0}
                  max={23}
                  placeholder="—"
                  aria-label={`${name} break start hour`}
                  value={d.breakStart ?? ""}
                  onChange={(e) => set(i, { breakStart: num(e.target.value) })}
                />
                <input
                  className="form-input"
                  type="number"
                  min={1}
                  max={24}
                  placeholder="—"
                  aria-label={`${name} break end hour`}
                  value={d.breakEnd ?? ""}
                  onChange={(e) => set(i, { breakEnd: num(e.target.value) })}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Copy ${name} to every day`}
                  onClick={() => onChange(week.map(() => ({ ...d })))}
                >
                  <Copy />
                  Copy to all
                </Button>
              </>
            ) : (
              <span className="week-closed">Closed</span>
            )}
          </div>
        );
      })}
      <small>Whole hours, 24-hour clock. Leave both break boxes empty for no break.</small>
    </fieldset>
  );
}

// The built-in demo photos an owner can pick.
const presets: { key: Shop["image"]; name: string }[] = [
  { key: "gents", name: "Classic barbershop" },
  { key: "ladies", name: "Beauty lounge" },
  { key: "hero", name: "Grooming studio" },
];

// Upload limits: 3 MB per picture, 5 pictures per salon.
const MAX_BYTES = 3 * 1024 * 1024;
const MAX_PHOTOS = 5;
// Makes an uploaded picture smaller so it fits in this browser's storage.
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.7);
}

// Add, upload, reorder and remove salon photos. The first photo is the cover.
export function GalleryEditor({
  shop,
  onChange,
}: {
  shop: Shop;
  onChange: (gallery: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [busy, setBusy] = useState(false);
  const gallery = shop.gallery?.length ? shop.gallery : [shop.image];
  const urls = shopImages({ ...shop, gallery });
  const move = (i: number, by: number) => {
    const next = [...gallery];
    const a = next[i];
    const b = next[i + by];
    if (a === undefined || b === undefined) return;
    next[i] = b;
    next[i + by] = a;
    onChange(next);
  };
  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return void toast.error("Choose a JPG, PNG or WebP photo. Video is not supported.");
    if (file.size > MAX_BYTES) return void toast.error("Each photo must be 3 MB or smaller.");
    setBusy(true);
    try {
      onChange([...gallery, await shrink(file)]);
    } catch {
      toast.error("That photo could not be read. Try another file.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const full = gallery.length >= MAX_PHOTOS;
  return (
    <div className="form-grid">
      <ul className="gallery-editor">
        {gallery.map((key, i) => (
          <li key={`${i}-${key.slice(0, 24)}`}>
            <img
              src={urls[i]}
              alt={`Salon photo ${i + 1}${i === 0 ? " (cover)" : ""}`}
              width={300}
              height={225}
            />
            <span className="status">{i === 0 ? "Cover photo" : `Photo ${i + 1}`}</span>
            <div className="record-actions">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Move photo ${i + 1} earlier`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Move photo ${i + 1} later`}
                disabled={i === gallery.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Remove photo ${i + 1}`}
                disabled={gallery.length === 1}
                onClick={() => onChange(gallery.filter((_, n) => n !== i))}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="record-actions">
        {presets.map((p) => (
          <Button
            key={p.key}
            type="button"
            variant="outline"
            size="sm"
            disabled={full || gallery.includes(p.key)}
            onClick={() => onChange([...gallery, p.key])}
          >
            Add “{p.name}”
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={full || busy}
          onClick={() => input.current?.click()}
        >
          <Upload />
          {busy ? "Preparing…" : "Upload a photo"}
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Upload a salon photo"
          onChange={(e) => void upload(e.target.files)}
        />
      </div>
      <p className="notice-box">
        Up to {MAX_PHOTOS} photos, 3 MB each, no video. The first photo is your cover. Uploaded
        photos are resized and kept only in this browser’s demo data — save to keep your changes.
        {full ? " Remove a photo to add another." : ""}
      </p>
    </div>
  );
}

// A bar chart of bookings over the next seven days.
export function BookingsChart({ bookings }: { bookings: Booking[] }) {
  const data = Array.from({ length: 7 }, (_, i) => {
    const day = nextDate(i);
    const rows = bookings.filter((b) => indiaDate(new Date(b.startAt)) === day);
    return {
      day: day.slice(5),
      Active: rows.filter((b) => !terminal.includes(b.status)).length,
      Completed: rows.filter((b) => b.status === "COMPLETED").length,
    };
  });
  if (!data.some((d) => d.Active || d.Completed))
    return (
      <p className="notice-box">
        No appointments in the next 7 days yet. This chart fills in from your real appointment book.
      </p>
    );
  return (
    <div
      className="chart-box"
      role="img"
      aria-label={`Appointments for the next 7 days: ${data.map((d) => `${d.day} ${d.Active + d.Completed}`).join(", ")}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} />
          <Tooltip cursor={{ fill: "var(--secondary)" }} />
          <Bar dataKey="Active" stackId="a" fill="var(--primary)" />
          <Bar dataKey="Completed" stackId="a" fill="var(--foreground)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
