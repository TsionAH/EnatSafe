"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui";
import {
  loginDemoRegistration,
  saveDemoRegistration,
  validateDemoLogin,
  validateRegistration,
} from "@/lib/onboarding";

export function RegisterScreen() {
  const router = useRouter();
  const nameId = useId();
  const identityId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const loginId = useId();
  const [mode, setMode] = useState<"register" | "login">("login");
  const [fullName, setFullName] = useState("");
  const [demoIdentityLabel, setDemoIdentityLabel] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submitRegister(event: React.FormEvent) {
    event.preventDefault();
    const validation = validateRegistration({
      fullName,
      demoIdentityLabel,
      password,
      confirmPassword,
    });
    if (validation) {
      setError(validation);
      return;
    }
    // Password is for demo UX only and is never persisted.
    saveDemoRegistration({ fullName, demoIdentityLabel });
    setPassword("");
    setConfirmPassword("");
    // Skip identity verification placeholder — go straight to Derash Home.
    router.push("/home");
  }

  function submitLogin(event: React.FormEvent) {
    event.preventDefault();
    const validation = validateDemoLogin(demoIdentityLabel);
    if (validation) {
      setError(validation);
      return;
    }
    const existing = loginDemoRegistration(demoIdentityLabel);
    if (!existing) {
      setError(
        "ይህ የማሳያ መለያ አልተገኘም። አዲስ ይመዝገቡ ወይም ትክክለኛውን መለያ ያስገቡ። / No demo account found for that label.",
      );
      return;
    }
    setError(null);
    router.push("/home");
  }

  return (
    <section className="mx-auto max-w-lg space-y-5">
      <div>
        <p className="text-sm font-medium text-forest">ENATSAFE</p>
        <h1 className="font-display text-3xl font-semibold text-forest">
          {mode === "login" ? "Welcome back" : "Create account"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink">
          Local demo identity only. Do not enter a real national ID, phone number, or
          personal story. Sign-in is browser-session based — not a production auth system.
        </p>
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant={mode === "login" ? "teal" : "quiet"}
          onClick={() => {
            setMode("login");
            setError(null);
          }}
        >
          ግባ / Sign in
        </Button>
        <Button
          type="button"
          variant={mode === "register" ? "teal" : "quiet"}
          onClick={() => {
            setMode("register");
            setError(null);
          }}
        >
          መመዝገብ / Register
        </Button>
      </div>

      {mode === "login" ? (
        <form
          onSubmit={submitLogin}
          className="space-y-4 rounded-3xl border border-lavender bg-white p-5"
        >
          <div>
            <label htmlFor={loginId} className="text-sm font-medium text-navy">
              የማሳያ መለያ / Demo identity label
            </label>
            <input
              id={loginId}
              value={demoIdentityLabel}
              onChange={(event) => setDemoIdentityLabel(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-2xl border border-navy/20 px-4 text-sm"
              placeholder="demo-user-A"
              autoComplete="username"
            />
            <p className="mt-2 text-xs leading-5 text-navy/70">
              If this label already exists in this browser, continue without verification.
            </p>
          </div>
          {error ? (
            <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
              {error}
            </p>
          ) : null}
          <Button type="submit">ወደ ደራሽ ቤት / Continue to Home</Button>
        </form>
      ) : (
        <form
          onSubmit={submitRegister}
          className="space-y-4 rounded-3xl border border-lavender bg-white p-5"
        >
          <div>
            <label htmlFor={nameId} className="text-sm font-medium text-navy">
              ሙሉ ስም / Full name
            </label>
            <input
              id={nameId}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-2xl border border-navy/20 px-4 text-sm"
              autoComplete="name"
            />
          </div>
          <div>
            <label htmlFor={identityId} className="text-sm font-medium text-navy">
              የማሳያ መለያ / Synthetic demo identity label
            </label>
            <input
              id={identityId}
              value={demoIdentityLabel}
              onChange={(event) => setDemoIdentityLabel(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-2xl border border-navy/20 px-4 text-sm"
              placeholder="demo-user-A"
              autoComplete="off"
            />
            <p className="mt-2 text-xs leading-5 text-navy/70">
              Not an Ethiopian National ID. Labels only.
            </p>
          </div>
          <div>
            <label htmlFor={passwordId} className="text-sm font-medium text-navy">
              የይለፍ ቃል / Password (not stored)
            </label>
            <input
              id={passwordId}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-2xl border border-navy/20 px-4 text-sm"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor={confirmId} className="text-sm font-medium text-navy">
              የይለፍ ቃል ማረጋገጫ / Confirm password
            </label>
            <input
              id={confirmId}
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-2xl border border-navy/20 px-4 text-sm"
              autoComplete="new-password"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
              {error}
            </p>
          ) : null}
          <Button type="submit">ወደ ደራሽ ቤት / Continue to Home</Button>
        </form>
      )}
    </section>
  );
}
