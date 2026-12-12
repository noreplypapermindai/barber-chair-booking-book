// The frame around every page: top bar, demo-mode bar, mobile menu and footer.

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Scissors,
  MapPin,
  ChevronDown,
  ArrowRight,
  Home,
  Search,
  CalendarDays,
  User,
  LogOut,
  FlaskConical,
  RotateCcw,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal, Confirm } from "./ui";
import { useStore, useCommand } from "@/lib/api/hooks";
import { currentUser } from "@/mocks/engine";
import { brand, dataMode } from "@/config/brand";
import { roleHome } from "@/features/auth/auth";

// Wraps every page with the header and footer.
export function Shell({ children }) {
  const state = useStore();
  const user = state ? currentUser(state) : null;
  const path = useLocation().pathname;
  const nav = useNavigate();
  const cmd = useCommand();

  const [roles, setRoles] = useState(false);
  const [city, setCity] = useState(false);

  // True on signed-in areas, which use their own side menu.
  const workspace = /^\/(owner|staff|admin|account)\//.test(path);

  // Live unread notification count for the signed-in user.
  const unreadCount =
    state && user ? state.notices.filter((n) => n.userId === user.id && !n.read).length : 0;

  async function switchRole(role) {
    await cmd.mutateAsync({ kind: "demoLogin", role });
    setRoles(false);
    nav(roleHome[role]);
  }

  return (
    <>
      <header className="site-header">
        <div className="container-page header-inner">
          <Link to="/" className="wordmark" aria-label={`${brand.name} home`}>
            <span className="brand-symbol">
              <Scissors size={22} />
            </span>
            <span>{brand.name}</span>
          </Link>
          <Button variant="ghost" className="header-location" onClick={() => setCity(true)}>
            <MapPin size={16} />
            <span>
              <span className="location-caption text-[9px] text-muted-foreground font-normal mb-1">
                YOUR CITY
              </span>
              {brand.city}
            </span>
            <ChevronDown size={12} />
          </Button>
          <nav className="header-links" aria-label="Main navigation">
            <Link to="/shops" className={path.startsWith("/shops") ? "nav-active" : ""}>
              Explore salons
            </Link>
            <Link to="/register/owner">
              List your salon <ArrowRight size={12} className="inline ml-1" />
            </Link>
            {user ? (
              <>
                {user.role === "CUSTOMER" && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="relative px-2"
                    aria-label="Notifications"
                  >
                    <Link to="/account/notifications">
                      <Bell size={16} />
                      {unreadCount > 0 && <span className="live-count">{unreadCount}</span>}
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" size="sm">
                  <Link to={roleHome[user.role]}>
                    <User />
                    {user.name.split(" ")[0]}
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={async () => {
                    await cmd.mutateAsync({ kind: "logout" });
                    nav("/login", { replace: true });
                  }}
                >
                  <LogOut />
                </Button>
              </>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link to="/login">
                  Sign in <ArrowRight />
                </Link>
              </Button>
            )}
          </nav>
        </div>
      </header>
      {dataMode === "mock" ? (
        <div className="demo-bar">
          <div className="container-page demo-inner">
            <span>
              <span className="demo-indicator">
                <span className="demo-dot" />
                DEMO MODE
              </span>
              <span className="demo-copy ml-3">
                Fictional salons. Local browser data. No real appointments.
              </span>
            </span>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[10px]">
                {user ? `${user.role.toLowerCase()} workspace` : "Take a look around"}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[10px]"
                onClick={() => setRoles(true)}
              >
                <FlaskConical size={12} />
                {user ? "Switch role" : "Try the demo"}
                <ChevronDown size={10} />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="demo-bar">
          <div className="container-page demo-inner">
            <span>
              <span className="demo-indicator">
                <span className="demo-dot" />
                LIVE API MODE
              </span>
              <span className="demo-copy ml-3">
                Connected to Spring Boot &amp; MySQL backend API.
              </span>
            </span>
          </div>
        </div>
      )}
      {children}
      {!workspace && (
        <footer className="site-footer">
          <div className="container-page">
            <div className="footer-top">
              <div>
                <div className="wordmark text-base">
                  <Scissors className="text-primary" size={20} />
                  {brand.name}
                </div>
                <p className="mt-2">Good grooming. Your time.</p>
              </div>
              <nav className="footer-links">
                <Link to="/shops">Explore salons</Link>
                <Link to="/register/owner">For salon owners</Link>
                <Link to="/account/support">Get in touch</Link>
                <Button variant="link" size="sm" onClick={() => setCity(true)}>
                  Demo &amp; legal notice
                </Button>
              </nav>
            </div>
            <div className="footer-bottom">
              <p>
                © {new Date().getFullYear()} {brand.name} · Made for {brand.city}
              </p>
              <p>
                {dataMode === "http"
                  ? "Spring Boot API mode · Pay at shop"
                  : "Fictional demo · Pay at shop only · No real booking or payment"}
              </p>
            </div>
          </div>
        </footer>
      )}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        <Link to="/" className={path === "/" ? "active" : ""}>
          <Home />
          Home
        </Link>
        <Link to="/shops" className={path.startsWith("/shops") ? "active" : ""}>
          <Search />
          Explore
        </Link>
        <Link
          to={user ? roleHome[user.role] : "/account/bookings"}
          className={workspace ? "active" : ""}
        >
          <CalendarDays />
          {user && user.role !== "CUSTOMER" ? "Workspace" : "Bookings"}
        </Link>
        <Link
          to={
            user?.role === "CUSTOMER" ? "/account/profile" : user ? roleHome[user.role] : "/login"
          }
        >
          <User />
          {user ? user.name.split(" ")[0] : "Account"}
        </Link>
      </nav>
      <Modal
        title="Explore the demo"
        description="Changes are shared across roles in this browser only, not between separate phones or devices."
        open={roles}
        onClose={() => setRoles(false)}
      >
        <div className="role-grid">
          {["CUSTOMER", "OWNER", "STAFF", "ADMIN"].map((r) => (
            <Button
              key={r}
              variant={user?.role === r ? "default" : "outline"}
              onClick={() => void switchRole(r)}
            >
              {r.charAt(0) + r.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>
        <Confirm
          title="Reset local demo?"
          description="This removes synthetic bookings, profile edits and applications from this browser. This cannot be undone."
          onConfirm={async () => {
            await cmd.mutateAsync({ kind: "reset" });
            setRoles(false);
            nav("/");
          }}
        >
          <RotateCcw />
          Reset demo data
        </Confirm>
        {user && (
          <Button
            variant="ghost"
            onClick={async () => {
              await cmd.mutateAsync({ kind: "logout" });
              setRoles(false);
              nav("/login", { replace: true });
            }}
          >
            Sign out
          </Button>
        )}
      </Modal>
      <Modal
        title={`Explore ${brand.city}`}
        description="Jump straight to a neighborhood or review demo details."
        open={city}
        onClose={() => setCity(false)}
      >
        <div className="record-row">
          <MapPin className="text-primary" />
          <div>
            <h3>{brand.city}, Madhya Pradesh</h3>
            <p>India Standard Time · INR · Pay at shop</p>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold mb-2">Browse by neighborhood</p>
          <div className="flex flex-wrap gap-2">
            {[
              "All areas",
              "Wright Town",
              "Vijay Nagar",
              "Napier Town",
              "Civil Lines",
              "Gorakhpur",
            ].map((area) => (
              <Button
                key={area}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCity(false);
                  nav(area === "All areas" ? "/shops" : `/shops?area=${encodeURIComponent(area)}`);
                }}
              >
                {area}
              </Button>
            ))}
          </div>
        </div>
        <p className="notice-box">
          These salons, photographs, reviews and profiles are synthetic. Do not enter sensitive
          personal information or real identity documents. The demo terms are not final legal
          policies.
        </p>
        <Button onClick={() => setCity(false)}>Continue in {brand.city}</Button>
      </Modal>
    </>
  );
}
