// Sign in, sign up, forgot password, reset password and email verification screens (all simulated for the demo).

import { useState } from "react";
import { Link, useNavigate, redirect } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, User, Store, Scissors, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/shared/ui";
import { useCommand } from "@/lib/api/hooks";
import { hydrateStore, snapshot } from "@/lib/api/client";
import { currentUser } from "@/mocks/engine";
import { dataMode } from "@/config/brand";
import type { Role } from "@/lib/api/contracts";
// Where each kind of user lands after signing in.
export const roleHome = {
  CUSTOMER: "/account/bookings",
  OWNER: "/owner/dashboard",
  STAFF: "/staff/dashboard",
  ADMIN: "/admin/dashboard",
} as const;

// Only allow returning to a page inside this site after sign-in.
export function safeNext(next: string | undefined) {
  return next?.startsWith("/") &&
    !next.startsWith("//") &&
    !next.includes("\\") &&
    !next.startsWith("/login")
    ? next
    : undefined;
}

// Protects a page: not signed in -> sign-in page; wrong role -> 'not allowed' page.
export function guard(role: Role, href: string) {
  if (typeof window === "undefined") return;
  hydrateStore();
  const user = currentUser(snapshot());
  if (!user) throw redirect({ to: "/login", search: { next: href } });
  if (user.role !== role) throw redirect({ to: "/403" });
}

// What counts as a valid sign-in / sign-up form.
const schema = z.object({
  name: z.string().optional(),
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters."),
  consent: z.boolean().optional(),
});
type Form = z.infer<typeof schema>;
// One component for all the sign-in related screens; `mode` picks which one.
export function AuthPage({
  mode = "login",
  owner = false,
  next,
}: {
  mode?: "login" | "register" | "verify" | "forgot" | "reset";
  owner?: boolean;
  next?: string;
}) {
  const nav = useNavigate();
  // `cmd` sends changes (save, book, cancel...) to the rule book.
  const cmd = useCommand();
  // Values this screen remembers while it is open (what was typed, which tab is selected...).
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(false);
  const [resent, setResent] = useState(false);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "", consent: false },
  });
  // One-click demo sign-in, then go to that role's home.
  const signIn = async (role: Role) => {
    await cmd.mutateAsync({ kind: "demoLogin", role });
    const destination = role === "CUSTOMER" ? safeNext(next) : undefined;
    if (destination) await nav({ href: destination });
    else await nav({ to: roleHome[role] });
  };
  // Screen: email verification (simulated).
  if (mode === "verify")
    return (
      <div className="auth-page">
        <div className="eyebrow">Simulated email verification</div>
        <h1>{expired ? "This link has expired" : "One more step"}</h1>
        <p className="intro">
          {expired
            ? "Verification links stop working after a while. Ask for a fresh one below."
            : "No email was sent. This is a local demo, so your profile is ready to use straight away."}
        </p>
        <div className="form-grid">
          {!expired && (
            <Button asChild>
              <Link to="/login" search={{}}>
                Continue to sign in <ArrowRight />
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              setResent(true);
              setExpired(false);
            }}
          >
            Resend verification (simulated)
          </Button>
          {!expired && (
            <Button
              variant="link"
              onClick={() => {
                setExpired(true);
                setResent(false);
              }}
            >
              Preview the expired-link screen
            </Button>
          )}
          {resent && (
            <p className="notice-box" role="status">
              Simulated resend. No email was sent; you can continue to sign in.
            </p>
          )}
        </div>
        <p className="notice-box mt-6">
          Real verification emails, tokens and expiry come from the production service. No email
          address is verified by this demo.
        </p>
      </div>
    );
  // Screen: forgot password.
  if (mode === "forgot")
    return (
      <div className="auth-page">
        <h1>Forgot your password?</h1>
        <p className="intro">Enter your email and we’ll point you to the next step.</p>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setDone(true);
          }}
        >
          <Field label="Email address">
            <input
              className="form-input"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Button>Send reset instructions</Button>
          {done && (
            <div className="notice-box" role="status">
              If an account exists for that address, reset instructions are on their way. In this
              demo no email is sent —{" "}
              <Link className="text-primary font-semibold" to="/reset-password">
                open the simulated reset page
              </Link>
              .
            </div>
          )}
          <Button asChild variant="link">
            <Link to="/login" search={{}}>
              Back to sign in
            </Link>
          </Button>
        </form>
      </div>
    );
  // Screen: choose a new password.
  if (mode === "reset")
    return (
      <div className="auth-page">
        <div className="eyebrow">Simulated password reset</div>
        <h1>Reset your password</h1>
        <p className="intro">
          A real reset link carries a secure one-time token. This demo skips that step and uses
          synthetic accounts only.
        </p>
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await cmd.mutateAsync({ kind: "resetPassword", email, password: pw });
              setDone(true);
              setPw("");
            } catch {
              /* Mutation presents error. */
            }
          }}
        >
          <Field label="Email address">
            <input
              className="form-input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="New password" hint="At least 8 characters. Never use a real password here.">
            <input
              className="form-input"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </Field>
          <Button disabled={cmd.isPending || dataMode === "http"}>Set new password</Button>
          {dataMode === "http" && (
            <p className="notice-box">
              Password reset needs the production service and is not available yet.
            </p>
          )}
          {done && (
            <p className="notice-box" role="status">
              If an account exists for that address, its password has been updated. You can sign in
              now.
            </p>
          )}
          <Button asChild variant="link">
            <Link to="/login" search={{}}>
              Back to sign in
            </Link>
          </Button>
        </form>
      </div>
    );
  return (
    <div className="auth-page">
      <div className="eyebrow">
        {mode === "register" ? "Make a little time for yourself" : "Welcome back"}
      </div>
      <h1>
        {mode === "register"
          ? owner
            ? "Your salon, online"
            : "Find your next fresh start"
          : "Good to see you again"}
      </h1>
      <p className="intro">
        {mode === "register"
          ? owner
            ? "Create a local owner profile and submit your fictional salon."
            : "Create a local demo account to book your next appointment."
          : "Sign in to book, manage your appointments, or look after your salon."}
      </p>
      <form
        className="form-grid"
        onSubmit={form.handleSubmit(async (value) => {
          try {
            if (mode === "register") {
              if (!value.name?.trim() || !value.consent) {
                form.setError("name", { message: "Enter your name and accept the demo terms." });
                return;
              }
              await cmd.mutateAsync({
                kind: "register",
                name: value.name,
                email: value.email,
                password: value.password,
                role: owner ? "OWNER" : "CUSTOMER",
              });
              await nav({ to: "/verify-email" });
            } else {
              const state = await cmd.mutateAsync({
                kind: "login",
                email: value.email,
                password: value.password,
              });
              const user = currentUser(state);
              if (user) {
                const dest = safeNext(next);
                if (dest) await nav({ href: dest });
                else await nav({ to: roleHome[user.role] });
              }
            }
          } catch {
            /* Mutation presents error. */
          }
        })}
      >
        {mode === "register" && (
          <Field label="Full name">
            <input className="form-input" autoComplete="name" {...form.register("name")} />
            {form.formState.errors.name && (
              <span className="text-xs text-destructive">{form.formState.errors.name.message}</span>
            )}
          </Field>
        )}
        <Field label="Email address">
          <input
            className="form-input"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...form.register("email")}
          />
          {form.formState.errors.email && (
            <span className="text-xs text-destructive">{form.formState.errors.email.message}</span>
          )}
        </Field>
        <Field label="Password">
          <input
            className="form-input"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="At least 8 characters"
            {...form.register("password")}
          />
          {form.formState.errors.password && (
            <span className="text-xs text-destructive">
              {form.formState.errors.password.message}
            </span>
          )}
        </Field>
        {mode === "login" ? (
          <Link to="/forgot-password" className="text-xs text-primary text-right">
            Forgot password?
          </Link>
        ) : (
          <label className="filter-option">
            <input type="checkbox" {...form.register("consent")} />I agree to the demonstration
            terms. Synthetic data only.
          </label>
        )}
        <Button disabled={cmd.isPending || dataMode === "http"}>
          {cmd.isPending ? "Please wait…" : mode === "login" ? "Sign in" : "Create demo account"}
          <ArrowRight />
        </Button>
        {dataMode === "http" && (
          <p className="notice-box">
            Production sign-in requires the Spring Boot authentication contract. Demo shortcuts are
            not available in HTTP mode.
          </p>
        )}
        <p className="text-xs text-muted-foreground text-center">
          {mode === "login" ? (
            <>
              New here?{" "}
              <Link className="text-primary font-semibold" to="/register">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link className="text-primary font-semibold" to="/login" search={{}}>
                Sign in
              </Link>
            </>
          )}
        </p>
      </form>
      {dataMode === "mock" && (
        <div className="demo-accounts">
          <h2>Take the demo for a spin</h2>
          <div className="role-grid">
            {(
              [
                { role: "CUSTOMER", label: "Customer", icon: User },
                { role: "OWNER", label: "Salon owner", icon: Store },
                { role: "STAFF", label: "Staff member", icon: Scissors },
                { role: "ADMIN", label: "Administrator", icon: Shield },
              ] as const
            ).map((r) => (
              <Button
                key={r.role}
                variant="outline"
                disabled={cmd.isPending}
                onClick={() => void signIn(r.role)}
              >
                <r.icon />
                {r.label}
              </Button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-3 leading-5">
            Simulated login. All changes stay in this browser. No real credentials needed.
          </p>
        </div>
      )}
    </div>
  );
}
