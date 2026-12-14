"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { experienceLevels, validateEnquiry, type EnquiryErrors } from "@/lib/academy";
import { Button } from "./Button";
import { Check } from "./icons";

const empty = { name: "", phone: "", email: "", programme: "", experience: "", message: "", company: "" };

/** Wrap in <Suspense>: reads ?programme= so "Enquire" buttons can preselect a class. */
const GENERAL = "General enquiry";

export function AcademyEnquiryForm({ classTitles }: { classTitles: string[] }) {
  const params = useSearchParams();
  const options = [...classTitles, GENERAL];
  const [form, setForm] = useState(() => {
    const programme = params.get("programme") ?? "";
    return { ...empty, programme: options.includes(programme) ? programme : "" };
  });
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof typeof empty, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field as keyof EnquiryErrors]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const { errors: clientErrors } = validateEnquiry(form);
    if (Object.keys(clientErrors).length) return setErrors(clientErrors);
    setStatus("sending");
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        throw new Error(data.error ?? "Something went wrong. Please try again.");
      }
      setStatus("sent");
    } catch (err) {
      setError((err as Error).message);
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div className="animate-fade-up py-10 text-center" role="status">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-burgundy-800 text-gold-300">
          <Check width={30} height={30} />
        </span>
        <h3 className="mt-6 text-4xl text-burgundy-900">
          Thank you, <em className="text-burgundy-600">{form.name.split(" ")[0]}</em>
        </h3>
        <p className="mx-auto mt-3 max-w-sm text-muted">
          Your enrolment enquiry has been received. We&apos;ll be in touch with course dates and fees as soon as enrolment opens.
        </p>
        <button
          type="button"
          onClick={() => {
            setForm(empty);
            setStatus("idle");
          }}
          className="mt-6 text-sm text-burgundy-700 underline-offset-4 hover:underline"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field label="Full name" error={errors.name} className="sm:col-span-2">
        <input className="input" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} aria-invalid={!!errors.name} placeholder="Your full name" />
      </Field>
      <Field label="Phone number" error={errors.phone}>
        <input className="input" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} aria-invalid={!!errors.phone} placeholder="0803 123 4567" />
      </Field>
      <Field label="Email address" error={errors.email}>
        <input className="input" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} aria-invalid={!!errors.email} placeholder="you@example.com" />
      </Field>
      <Field label="Class of interest" error={errors.programme}>
        <select className="input" value={form.programme} onChange={(e) => update("programme", e.target.value)} aria-invalid={!!errors.programme}>
          <option value="">Select a class</option>
          {options.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Your experience" error={errors.experience}>
        <select className="input" value={form.experience} onChange={(e) => update("experience", e.target.value)} aria-invalid={!!errors.experience}>
          <option value="">Select your level</option>
          {experienceLevels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Anything you'd like us to know? (optional)" error={errors.message} className="sm:col-span-2">
        <textarea className="input min-h-28 resize-y" value={form.message} onChange={(e) => update("message", e.target.value)} aria-invalid={!!errors.message} maxLength={800} placeholder="Your goals, preferred schedule (weekdays / weekends), questions…" />
      </Field>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company
          <input tabIndex={-1} autoComplete="off" value={form.company} onChange={(e) => update("company", e.target.value)} />
        </label>
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800 sm:col-span-2">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={status === "sending"} className="w-full rounded-lg!">
          {status === "sending" ? "Sending…" : "Send enquiry"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, error, className = "", children }: { label: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm text-ink/80">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-burgundy-600">{error}</span>}
    </label>
  );
}
