"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import type { AcademyClass, ClassEnrolment, Enquiry } from "@/lib/academy";
import type { AvailabilitySettings, Booking } from "@/lib/booking/types";
import type { Service } from "@/lib/services";
import { AcademyManager } from "./AcademyManager";
import { ServicesManager } from "./ServicesManager";
import { AvailabilityManager } from "./AvailabilityManager";
import { BookingsManager } from "./BookingsManager";
import { EnquiriesManager } from "./EnquiriesManager";

type Tab = "bookings" | "services" | "academy" | "availability" | "enquiries";

const TABS: { id: Tab; label: string }[] = [
  { id: "bookings", label: "Bookings" },
  { id: "services", label: "Services" },
  { id: "academy", label: "Academy" },
  { id: "availability", label: "Hours" },
  { id: "enquiries", label: "Enquiries" },
];

export function AdminApp() {
  const [auth, setAuth] = useState<"loading" | "in" | "out">("loading");
  const [configured, setConfigured] = useState(true);
  const [tab, setTab] = useState<Tab>("bookings");
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [settings, setSettings] = useState<AvailabilitySettings | null>(null);
  const [enquiries, setEnquiries] = useState<Enquiry[] | null>(null);
  const [services, setServices] = useState<Service[] | null>(null);
  const [classes, setClasses] = useState<AcademyClass[] | null>(null);
  const [enrolments, setEnrolments] = useState<ClassEnrolment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** fetch wrapper that drops back to the login screen on 401 */
  const api = useCallback(async (url: string, init?: RequestInit) => {
    const res = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    if (res.status === 401) {
      setAuth("out");
      throw new Error("Your session has expired. Please sign in again.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
    return data;
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const [b, s, q, sv, ac] = await Promise.all([
        api("/api/admin/bookings"),
        api("/api/admin/settings"),
        api("/api/admin/enquiries"),
        api("/api/admin/services"),
        api("/api/admin/classes"),
      ]);
      setBookings(b.bookings as Booking[]);
      setSettings(s.settings as AvailabilitySettings);
      setEnquiries(q.enquiries as Enquiry[]);
      setServices(sv.services as Service[]);
      setClasses(ac.classes as AcademyClass[]);
      setEnrolments(ac.enrolments as ClassEnrolment[]);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [api]);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setConfigured(d.configured);
        setAuth(d.authenticated ? "in" : "out");
        if (d.authenticated) refresh();
      })
      .catch(() => setAuth("out"));
  }, [refresh]);

  async function logout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuth("out");
    setBookings(null);
    setSettings(null);
    setEnquiries(null);
    setServices(null);
    setClasses(null);
    setEnrolments(null);
  }

  if (auth === "loading") return <div className="mx-auto mt-20 h-64 max-w-md animate-pulse rounded-[2rem] bg-sand/60" />;
  if (auth === "out")
    return (
      <Login
        configured={configured}
        onSuccess={() => {
          setAuth("in");
          refresh();
        }}
      />
    );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">The Joe Edit</p>
          <h1 className="mt-2 text-3xl text-ink sm:text-4xl">Studio dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={refresh} className="rounded-full px-4 py-2 text-sm text-muted hover:bg-sand hover:text-burgundy-800">
            Refresh
          </button>
          <button type="button" onClick={logout} className="rounded-full px-4 py-2 text-sm text-muted hover:bg-sand hover:text-burgundy-800">
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 grid w-full grid-cols-3 gap-1 rounded-2xl bg-lilac-100 p-1 sm:inline-flex sm:w-auto sm:rounded-full" role="tablist">
        {TABS.map(({ id: t, label }) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`flex flex-1 shrink-0 items-center justify-center rounded-full px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-all sm:flex-none sm:px-5 sm:text-sm ${
              tab === t ? "bg-ivory text-burgundy-900 shadow-sm" : "text-muted hover:text-burgundy-800"
            }`}
          >
            {label}
            {t === "enquiries" && enquiries && enquiries.some((e) => e.status === "new") && (
              <span className="ml-2 rounded-full bg-burgundy-800 px-1.5 py-0.5 text-[0.6rem] text-ivory">
                {enquiries.filter((e) => e.status === "new").length}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800">
          {error}
        </p>
      )}

      <div className="mt-8">
        {!bookings || !settings || !enquiries || !services || !classes || !enrolments ? (
          <div className="h-96 animate-pulse rounded-[2rem] bg-sand/60" />
        ) : tab === "services" ? (
          <ServicesManager services={services} setServices={setServices} api={api} />
        ) : tab === "academy" ? (
          <AcademyManager classes={classes} setClasses={setClasses} enrolments={enrolments} setEnrolments={setEnrolments} api={api} />
        ) : tab === "bookings" ? (
          <BookingsManager bookings={bookings} setBookings={setBookings} api={api} />
        ) : tab === "enquiries" ? (
          <EnquiriesManager enquiries={enquiries} setEnquiries={setEnquiries} api={api} />
        ) : (
          <AvailabilityManager settings={settings} setSettings={setSettings} bookings={bookings} api={api} />
        )}
      </div>
    </div>
  );
}

function Login({ configured, onSuccess }: { configured: boolean; onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return setError("Please enter the password.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Sign in failed.");
      onSuccess();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-10 max-w-md rounded-[2rem] bg-ivory p-10 ring-1 ring-burgundy-900/5" noValidate>
      <p className="eyebrow">Owner access</p>
      <h1 className="mt-2 text-4xl text-burgundy-900">Studio dashboard</h1>
      {!configured && (
        <p className="mt-5 rounded-xl bg-lilac-100 px-4 py-3 text-sm text-burgundy-900">
          No admin password is set. Add <code>ADMIN_PASSWORD</code> to <code>.env.local</code> and restart the server.
        </p>
      )}
      <label className="mt-8 block">
        <span className="mb-2 block text-xs font-medium tracking-[0.14em] text-burgundy-900 uppercase">Password</span>
        <input
          type="password"
          className="input"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!error}
          autoFocus
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-burgundy-600">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy} className="mt-8 w-full">
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export type Api = (url: string, init?: RequestInit) => Promise<Record<string, unknown>>;
