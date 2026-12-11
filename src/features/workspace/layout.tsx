// The side menu and frame for signed-in areas (customer, owner, staff, admin).

import type { ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Scissors,
  Settings,
  Star,
  Coffee,
  ShieldCheck,
  Store,
  Bell,
  LifeBuoy,
  User,
  CalendarOff,
  ClipboardList,
} from "lucide-react";
import { useStore } from "@/lib/api/hooks";
import { currentUser } from "@/mocks/engine";
import { Empty } from "@/components/shared/ui";
// The side-menu links for each kind of user.
const ownerLinks = [
  { to: "/owner/dashboard", name: "Overview", icon: LayoutDashboard },
  { to: "/owner/calendar", name: "Calendar", icon: CalendarDays },
  { to: "/owner/walk-ins", name: "Walk-ins", icon: Coffee },
  { to: "/owner/services", name: "Services", icon: Scissors },
  { to: "/owner/staff", name: "Staff", icon: Users },
  { to: "/owner/holidays", name: "Holidays & leave", icon: CalendarOff },
  { to: "/owner/reviews", name: "Reviews", icon: Star },
  { to: "/owner/settings", name: "Shop settings", icon: Settings },
  { to: "/owner/approval", name: "Approval", icon: ShieldCheck },
  { to: "/owner/onboarding", name: "Add a salon", icon: Store },
] as const;
const customerLinks = [
  { to: "/account/bookings", name: "My appointments", icon: CalendarDays },
  { to: "/account/profile", name: "My profile", icon: User },
  { to: "/account/notifications", name: "Notifications", icon: Bell },
  { to: "/account/support", name: "Support", icon: LifeBuoy },
] as const;
const staffLinks = [
  { to: "/staff/dashboard", name: "My agenda", icon: CalendarDays },
  { to: "/staff/leave", name: "Leave requests", icon: CalendarOff },
  { to: "/staff/profile", name: "My profile", icon: User },
] as const;
const adminLinks = [
  { to: "/admin/dashboard", name: "Overview", icon: LayoutDashboard },
  { to: "/admin/approvals", name: "Approvals", icon: ShieldCheck },
  { to: "/admin/shops", name: "Salons", icon: Store },
  { to: "/admin/users", name: "Users", icon: Users },
  { to: "/admin/operations", name: "Operations", icon: ClipboardList },
] as const;
// Draws the side menu for the signed-in user's role, with the page beside it.
export function Workspace({ children }: { children: ReactNode }) {
  // The current data; the screen re-draws whenever it changes.
  const s = useStore();
  const path = useLocation().pathname;
  const u = s ? currentUser(s) : null;
  if (!u)
    return (
      <div className="container-page section">
        <Empty title="Sign in to your workspace" description="Use a demo account to continue." />
      </div>
    );
  const links =
    u.role === "OWNER"
      ? ownerLinks
      : u.role === "STAFF"
        ? staffLinks
        : u.role === "ADMIN"
          ? adminLinks
          : customerLinks;
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <p className="workspace-label">{u.role.toLowerCase()} workspace</p>
        <nav className="workspace-links" aria-label="Workspace navigation">
          {links.map((x) => (
            <Link key={x.to} to={x.to} className={path === x.to ? "active" : ""}>
              <x.icon />
              {x.name}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="workspace-main">{children}</main>
    </div>
  );
}
