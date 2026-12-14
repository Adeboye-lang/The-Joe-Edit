"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { FormStep } from "@/components/FormShell";
import { Check, WhatsApp } from "@/components/icons";
import { experienceLevels, sessionDates, validateClassBooking, type AcademyClass, type ClassBookingErrors } from "@/lib/academy";
import { formatDateShort, formatPrice, formatTime } from "@/lib/format";
import { whatsappLink } from "@/lib/site";

type Booked = {
  reference: string;
  classTitle: string;
  date: string;
  endDate?: string;
  startTime: string;
  fee: number | null;
  name: string;
  phone: string;
  email: string;
};

const empty = { name: "", phone: "", email: "", experience: "", message: "", company: "" };

/** Book a seat on an upcoming class date (dates and seats are set in the dashboard). */
export function ClassBookingForm({ classes }: { classes: AcademyClass[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const paramClass = params.get("class") ?? "";

  const [classId, setClassId] = useState(classes.some((c) => c.id === paramClass) ? paramClass : (classes[0]?.id ?? ""));
  const [prevParam, setPrevParam] = useState(paramClass);
  if (prevParam !== paramClass) {
    setPrevParam(paramClass);
    if (classes.some((c) => c.id === paramClass)) setClassId(paramClass);
  }

  const cls = classes.find((c) => c.id === classId);
  const [rawSession, setSessionId] = useState("");
  const sessionId = cls?.sessions.some((s) => s.id === rawSession && s.seatsTaken < s.seats) ? rawSession : "";
  const session = cls?.sessions.find((s) => s.id === sessionId);

  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<ClassBookingErrors>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booked | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  function update(field: keyof typeof empty, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field as keyof ClassBookingErrors]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = { sessionId, ...form };
    const { errors: v } = validateClassBooking(payload);
    if (Object.keys(v).length) return setErrors(v);
    setBusy(true);
    try {
      const res = await fetch("/api/class-bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201) {
        setBooked(data.enrolment);
        setForm(empty);
        setSessionId("");
        router.refresh(); // update seats left
        topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (res.status === 409) {
        setSessionId("");
        router.refresh();
      }
      if (data.fieldErrors) setErrors(data.fieldErrors);
      setError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (booked) {
    const msg = `Hello The Joe Edit! I've booked a seat on ${booked.classTitle} (${sessionDates(booked, formatDateShort)}, ${formatTime(booked.startTime)}). My reference is ${booked.reference}.`;
    return (
      <div ref={topRef} className="scroll-mt-28 animate-fade-up text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-burgundy-800 text-gold-300">
          <Check width={30} height={30} />
        </span>
        <h3 className="mt-5 text-3xl text-ink">Your seat is booked, {booked.name.split(" ")[0]}!</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">We&apos;ll contact you on {booked.phone} with everything you need before the class.</p>
        <dl className="card mt-6 grid gap-4 p-5 text-left text-sm sm:grid-cols-2 sm:p-6">
          <Detail label="Reference">
            <span className="font-mono tracking-wider text-burgundy-800">{booked.reference}</span>
          </Detail>
          <Detail label="Class">{booked.classTitle}</Detail>
          <Detail label="Date">{sessionDates(booked, formatDateShort)}</Detail>
          <Detail label="Starts">{formatTime(booked.startTime)}</Detail>
          <Detail label="Fee">{booked.fee === null ? "Shared with you on WhatsApp" : formatPrice(booked.fee)}</Detail>
          <Detail label="Email">{booked.email}</Detail>
        </dl>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href={whatsappLink(msg)} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
            <WhatsApp width={16} height={16} /> Send to us on WhatsApp
          </a>
          <button type="button" onClick={() => setBooked(null)} className={buttonClass("outline")}>
            Book another seat
          </button>
        </div>
      </div>
    );
  }

  if (!classes.length) {
    return (
      <p className="card p-6 text-center text-muted">
        No class dates are open right now. <Link href="#enquire" className="text-burgundy-800 underline">Send an enquiry</Link> and we&apos;ll let you know when the next class opens.
      </p>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-28">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormStep n={1}>Choose your class &amp; date</FormStep>
        <Field label="Class *">
          <select
            className="input"
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSessionId("");
            }}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
                {c.fee !== null ? ` · ${formatPrice(c.fee)}` : ""}
              </option>
            ))}
          </select>
        </Field>

        <div>
          <p className="mb-2 text-sm text-ink/80">Choose a date *</p>
          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Class dates">
            {cls?.sessions.map((s) => {
              const left = s.seats - s.seatsTaken;
              const full = left <= 0;
              const selected = sessionId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={full}
                  onClick={() => {
                    setSessionId(s.id);
                    setErrors((er) => ({ ...er, sessionId: undefined }));
                  }}
                  className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    selected ? "border-burgundy-800 bg-burgundy-800 text-ivory" : "border-burgundy-900/15 bg-white text-ink hover:border-burgundy-700"
                  }`}
                >
                  <span className="block font-medium">{sessionDates(s, formatDateShort)}</span>
                  <span className={`block text-xs ${selected ? "text-ivory/80" : "text-muted"}`}>
                    {formatTime(s.startTime)}
                    {s.endTime ? ` to ${formatTime(s.endTime)}` : ""} · {full ? "Full" : `${left} seat${left === 1 ? "" : "s"} left`}
                    {s.note ? ` · ${s.note}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.sessionId && <span className="mt-1.5 block text-sm text-burgundy-600">{errors.sessionId}</span>}
        </div>

        <div className="pt-3">
          <FormStep n={2}>Your details</FormStep>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name *" error={errors.name}>
            <input className="input" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} aria-invalid={!!errors.name} />
          </Field>
          <Field label="Phone number *" error={errors.phone}>
            <input className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="+234..." value={form.phone} onChange={(e) => update("phone", e.target.value)} aria-invalid={!!errors.phone} />
          </Field>
        </div>
        <Field label="Email *" error={errors.email}>
          <input className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} aria-invalid={!!errors.email} />
        </Field>
        <Field label="Your experience *" error={errors.experience}>
          <select className="input" value={form.experience} onChange={(e) => update("experience", e.target.value)} aria-invalid={!!errors.experience}>
            <option value="">Choose one</option>
            {experienceLevels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Message" error={errors.message}>
          <textarea className="input min-h-24 resize-y" value={form.message} maxLength={800} onChange={(e) => update("message", e.target.value)} placeholder="Anything we should know?" />
        </Field>

        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Company
            <input tabIndex={-1} autoComplete="off" value={form.company} onChange={(e) => update("company", e.target.value)} />
          </label>
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className={`w-full rounded-lg px-6 py-3.5 text-sm font-semibold text-ivory transition-colors ${session ? "bg-burgundy-800 hover:bg-burgundy-900" : "bg-burgundy-800/45"} disabled:cursor-wait`}
        >
          {busy ? "Booking…" : session ? "Book my seat" : "Choose a class date"}
        </button>
        <p className="text-center text-xs text-muted">We&apos;ll confirm your seat and share payment details on WhatsApp.</p>
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm text-ink/80">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-burgundy-600">{error}</span>}
    </label>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs tracking-[0.14em] text-muted uppercase">{label}</dt>
      <dd className="mt-1 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
