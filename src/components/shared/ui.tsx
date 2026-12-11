// Small building blocks reused on many screens: photos, status labels, empty states, form fields and pop-ups.

import type { ReactNode } from "react";
import { useState } from "react";
import { CalendarDays, AlertCircle, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Shop } from "@/lib/api/contracts";
import hero from "@/assets/hero.webp.asset.json";
import gents from "@/assets/gents.webp.asset.json";
import ladies from "@/assets/ladies.webp.asset.json";
// The three built-in demo photos.
export const images = { hero: hero.url, gents: gents.url, ladies: ladies.url };
/** Ordered photo addresses for a salon: its saved gallery (preset names or uploaded pictures), else its single cover. */
export function shopImages(shop: Pick<Shop, "image" | "gallery">): string[] {
  const keys = shop.gallery?.length ? shop.gallery : [shop.image];
  return keys.map((k) => (k in images ? images[k as keyof typeof images] : k));
}

/** A salon with a browsable gallery: its own photos, or the demo set led by its cover when none were saved. */
export function withGallery(shop: Shop): Shop & { gallery: string[] } {
  return {
    ...shop,
    gallery: shop.gallery?.length
      ? shop.gallery
      : [shop.image, ...(["hero", "gents", "ladies"] as const).filter((k) => k !== shop.image)],
  };
}

// A salon photo, with a placeholder icon if the picture fails to load.
export function Photo({
  shop,
  className = "",
  eager = false,
  index = 0,
}: {
  shop: Shop;
  className?: string;
  eager?: boolean;
  index?: number;
}) {
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [failed, setFailed] = useState(false);
  const list = shopImages(shop);
  const src = list[index] ?? list[0];
  return failed ? (
    <div
      className={`flex h-full items-center justify-center bg-secondary text-muted-foreground ${className}`}
      role="img"
      aria-label={`${shop.name} photo unavailable`}
    >
      <ImageOff size={36} />
    </div>
  ) : (
    <img
      className={className}
      src={src}
      alt={`${shop.name} — fictional salon interior`}
      width={900}
      height={675}
      loading={eager ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}

// A small coloured label: green for good, amber for waiting, red for stopped.
export function StatusBadge({ value }: { value: string }) {
  const success = ["CONFIRMED", "COMPLETED", "APPROVED", "ACTIVE", "Open now", "RESOLVED"];
  const warning = ["AWAITING_APPROVAL", "PENDING", "CHANGES_REQUESTED", "CHECKED_IN", "IN_SERVICE"];
  return (
    <span
      className={`status ${success.includes(value) ? "success" : warning.includes(value) ? "warning" : ["SUSPENDED", "CANCELLED", "REJECTED", "NO_SHOW"].includes(value) ? "danger" : ""}`}
    >
      {value
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/^./, (c) => c.toUpperCase())}
    </span>
  );
}

// A friendly message shown when a list has nothing in it.
export function Empty({
  title = "Nothing here yet",
  description = "Your next appointment starts with a little exploring.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <CalendarDays size={30} />
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}

// Shown when something could not load, with a 'Try again' button.
export function ErrorState({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div className="empty-state" role="alert">
      <AlertCircle />
      <h2>Something needs attention</h2>
      <p>{error.message}</p>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// A form field: label on top, the input, and an optional hint.
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      {label}
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

// A pop-up window.
export function Modal({
  title,
  description,
  open,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-auto">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description ?? "Make your selection below."}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}

// A button that first asks for a reason in a pop-up, then runs the action.
export function Confirm({
  title,
  description,
  onConfirm,
  children,
}: {
  title: string;
  description: string;
  onConfirm: (reason: string) => Promise<unknown>;
  children: ReactNode;
}) {
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Modal title={title} description={description} open={open} onClose={() => setOpen(false)}>
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await onConfirm(reason);
              setOpen(false);
            } catch {
              /* Mutation presents error. */
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Reason or note">
            <textarea
              className="form-input"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <Button disabled={busy}>{busy ? "Saving…" : "Confirm"}</Button>
        </form>
      </Modal>
    </>
  );
}
