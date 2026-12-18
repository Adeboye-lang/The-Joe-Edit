
"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/Button";
import { FormStep } from "@/components/FormShell";
import { Check, WhatsApp } from "@/components/icons";
import type { DayStatus, PublicBooking, Slot } from "@/lib/booking/types";
import { validateBooking, type FieldErrors } from "@/lib/booking/validation";
import { formatDateLong, formatDuration, formatPrice, formatTime } from "@/lib/format";
import type { Service } from "@/lib/services";
import { site, whatsappLink } from "@/lib/site";

type MonthData = { month: string; today: string; maxDate: string; days: Record<string, DayStatus> };

/** Today's date in Abuja as YYYY-MM-DD (the server re-checks everything). */
function lagosToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

function nextMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

const emptyForm = { name: "", phone: "", email: "", address: "", notes: "", company: "" };

/**
 * Single-page booking form: service, date, available times, then contact details.
 * Availability and double-booking protection come from /api/availability and /api/bookings.
 */
export function BookingForm({ services }: { services: Service[] }) {
  const params = useSearchParams();
  const getService = (id: string) => services.find((s) => s.id === id);
  const studioServices = services.filter((s) => s.location === "studio");
  const homeServices = services.filter((s) => s.location === "home");
  const paramService = params.get("service") ?? "";

  const [serviceId, setServiceId] = useState(getService(paramService)?.id ?? "");
  const service = getService(serviceId);

  // "Book" links on service cards change ?service= without remounting the form.
  const [prevParam, setPrevParam] = useState(paramService);
  const [confirmed, setConfirmed] = useState<PublicBooking | null>(null);
  if (prevParam !== paramService) {
    setPrevParam(paramService);
    const next = getService(paramService);
    if (next) {
      setServiceId(next.id);
      setConfirmed(null);
    }
  }

  const [today] = useState(lagosToday);
  const [pickedDate, setPickedDate] = useState<string | null>(null); // null until the visitor chooses one
  const [suggested, setSuggested] = useState<{ serviceId: string; date: string | null; maxDate: string } | null>(null);
  const [rawTime, setTime] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // ——— Suggest the first available day for the chosen service ———
  useEffect(() => {
    if (!serviceId) return;
    const ctrl = new AbortController();
    const load = (month: string, tries: number): Promise<void> =>
      fetch(`/api/availability?serviceId=${serviceId}&month=${month}`, { signal: ctrl.signal, cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
        .then((data: MonthData) => {
          const first = Object.keys(data.days)
            .sort()
            .find((d) => d >= data.today && data.days[d] === "available");
          if (first || tries <= 0) setSuggested({ serviceId, date: first ?? null, maxDate: data.maxDate });
          else return load(nextMonth(data.month), tries - 1);
        });
    load("", 2).catch(() => {
      if (!ctrl.signal.aborted) setSuggested({ serviceId, date: null, maxDate: "" });
    });
    return () => ctrl.abort();
  }, [serviceId, reloadTick]);

  const suggestion = suggested?.serviceId === serviceId ? suggested : null;
  // Until the visitor picks a date: the first open day for their service (or today).
  const date = pickedDate ?? (suggestion ? (suggestion.date ?? today) : serviceId ? null : today);
  const maxDate = suggestion?.maxDate || undefined;

  // ——— Times for the chosen day ———
  const slotKey = serviceId && date ? `${serviceId}|${date}|${reloadTick}` : null;
  const [slotState, setSlotState] = useState<{ key: string; slots?: Slot[]; error?: string } | null>(null);
  useEffect(() => {
    if (!slotKey) return;
    const ctrl = new AbortController();
    fetch(`/api/availability?serviceId=${serviceId}&date=${date}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data: { slots: Slot[] }) => setSlotState({ key: slotKey, slots: data.slots }))
      .catch(() => {
        if (!ctrl.signal.aborted) setSlotState({ key: slotKey, error: "We couldn't load times for this day. Please try again." });
      });
    return () => ctrl.abort();
  }, [slotKey, serviceId, date]);
  const loadingSlots = !!slotKey && slotState?.key !== slotKey;
  const slots = slotKey && !loadingSlots ? (slotState?.slots ?? null) : null;
  const slotError = slotKey && !loadingSlots ? slotState?.error : undefined;
  const openSlots = slots?.filter((s) => s.available) ?? [];

  // A chosen time only counts while it's still offered for this service and day.
  const time = rawTime && openSlots.some((s) => s.time === rawTime) ? rawTime : null;
  const ready = !!service && !!date && !!time;

  function update(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field as keyof FieldErrors]) setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const payload = { serviceId, date: date ?? "", time: time ?? "", ...form };
    const { errors: clientErrors } = validateBooking(payload, service);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201) {
        setConfirmed(data.booking);
        setForm(emptyForm);
        setTime(null);
        setReloadTick((t) => t + 1);
        topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (res.status === 409) {
        setTime(null);
        setReloadTick((t) => t + 1);
      }
      if (data.fieldErrors) setErrors(data.fieldErrors);
      setSubmitError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setSubmitError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <div ref={topRef} className="scroll-mt-28">
        <Confirmation booking={confirmed} onAgain={() => setConfirmed(null)} />
      </div>
    );
  }

  return (
    <div ref={topRef} className="scroll-mt-28">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormStep n={1}>Choose your service</FormStep>
        <Field label="Service *" error={errors.serviceId}>
          <select
            className="input"
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value);
              setTime(null);
              setErrors((er) => ({ ...er, serviceId: undefined, address: undefined }));
            }}
            aria-invalid={!!errors.serviceId}
          >
            <option value="">Choose a service</option>
            {studioServices.length > 0 && <optgroup label="At the studio">
              {studioServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {formatPrice(s.price, s.priceFrom)}
                </option>
              ))}
            </optgroup>}
            {homeServices.length > 0 && <optgroup label="Home service">
              {homeServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {formatPrice(s.price, s.priceFrom)}
                </option>
              ))}
            </optgroup>}
          </select>
          {service && (
            <span className="mt-1.5 block text-xs text-muted">
              {formatDuration(service.durationMinutes)} · {service.location === "home" ? "We come to you, anywhere in Abuja" : `At the studio, ${site.location.addressLine}`}
            </span>
          )}
        </Field>

        <div className="pt-3">
          <FormStep n={2}>Pick a date &amp; time</FormStep>
        </div>
        <Field label="Choose a date" error={errors.date}>
          <input
            type="date"
            className="input"
            value={date ?? ""}
            min={today}
            max={maxDate}
            onChange={(e) => {
              setPickedDate(e.target.value || null);
              setTime(null);
            }}
            aria-invalid={!!errors.date}
          />
        </Field>

        <div>
          <p className="mb-2 text-sm text-ink/80">Available times</p>
          {!service ? (
            <p className="text-sm text-muted">Choose a service to see available times.</p>
          ) : !date || loadingSlots ? (
            <div className="flex flex-wrap gap-2.5" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="h-10 w-24 animate-pulse rounded-lg bg-lilac-100" />
              ))}
            </div>
          ) : slotError ? (
            <p role="alert" className="text-sm text-burgundy-700">
              {slotError}{" "}
              <button type="button" className="underline" onClick={() => setReloadTick((t) => t + 1)}>
                Try again
              </button>
            </p>
          ) : openSlots.length === 0 ? (
            <p className="text-sm text-muted">
              No times available on {formatDateLong(date)}. We&apos;re open Monday to Saturday, so please try another date.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 min-[380px]:grid-cols-3 sm:grid-cols-4" role="radiogroup" aria-label="Available times">
              {openSlots.map((s) => {
                const selected = time === s.time;
                return (
                  <button
                    key={s.time}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setTime(s.time);
                      setErrors((er) => ({ ...er, time: undefined }));
                    }}
                    className={`rounded-lg border px-2 py-2.5 text-sm transition-colors ${
                      selected
                        ? "border-burgundy-800 bg-burgundy-800 text-ivory"
                        : "border-burgundy-900/15 bg-white text-ink hover:border-burgundy-700"
                    }`}
                  >
                    {formatTime(s.time)}
                  </button>
                );
              })}
            </div>
          )}
          {errors.time && <span className="mt-1.5 block text-sm text-burgundy-600">{errors.time}</span>}
        </div>

        <div className="pt-3">
          <FormStep n={3}>Your details</FormStep>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name *" error={errors.name}>
            <input
              className="input"
              autoComplete="name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              aria-invalid={!!errors.name}
            />
          </Field>
          <Field label="Phone number *" error={errors.phone}>
            <input
              className="input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              aria-invalid={!!errors.phone}
              placeholder="+234..."
            />
          </Field>
        </div>

        <Field label="Email * (for your booking confirmation)" error={errors.email}>
          <input
            className="input"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            aria-invalid={!!errors.email}
          />
        </Field>

        {service?.location === "home" && (
          <Field label="Home address in Abuja *" error={errors.address}>
            <input
              className="input"
              autoComplete="street-address"
              value={form.address}
              onChange={(e) => update("address", e.target.value)}
              aria-invalid={!!errors.address}
              placeholder="House number, street, area"
            />
          </Field>
        )}

        <Field label="Message" error={errors.notes}>
          <textarea
            className="input min-h-24 resize-y"
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            aria-invalid={!!errors.notes}
            maxLength={500}
            placeholder="Anything else we should know?"
          />
        </Field>

        {/* Honeypot: hidden from people, tempting to bots */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Company
            <input tabIndex={-1} autoComplete="off" value={form.company} onChange={(e) => update("company", e.target.value)} />
          </label>
        </div>

        {submitError && (
          <p role="alert" className="rounded-lg border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`w-full rounded-lg px-6 py-3.5 text-sm font-semibold text-ivory transition-colors ${
            ready ? "bg-burgundy-800 hover:bg-burgundy-900" : "bg-burgundy-800/45"
          } disabled:cursor-wait`}
        >
          {submitting ? "Booking…" : ready ? "Book appointment" : service ? "Choose a time" : "Choose a service and time"}
        </button>
        <p className="text-center text-xs text-muted">
          Payment is made at your appointment. Questions? Call {site.phone.display} or chat on WhatsApp.
        </p>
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

function Confirmation({ booking, onAgain }: { booking: PublicBooking; onAgain: () => void }) {
  const message = `Hello The Joe Edit! I've just booked ${booking.serviceName} on ${formatDateLong(booking.date)} at ${formatTime(
    booking.time,
  )}. My booking reference is ${booking.reference}.`;

  return (
    <div className="animate-fade-up text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-burgundy-800 text-gold-300">
        <Check width={30} height={30} />
      </span>
      <h3 className="mt-5 text-3xl text-ink">You&apos;re booked, {booking.name.split(" ")[0]}!</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
        Your appointment is reserved. Keep your reference handy. We&apos;ll contact you on {booking.phone} if anything changes.
      </p>

      <div className="card mt-6 p-5 text-left sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-burgundy-900/10 pb-4">
          <span className="text-xs tracking-[0.16em] text-muted uppercase">Reference</span>
          <span className="font-mono text-lg tracking-wider text-burgundy-800">{booking.reference}</span>
        </div>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <Detail label="Service">{booking.serviceName}</Detail>
          <Detail label="Price">{formatPrice(booking.price, booking.priceFrom)}</Detail>
          <Detail label="Date">{formatDateLong(booking.date)}</Detail>
          <Detail label="Time">
            {formatTime(booking.time)} · {formatDuration(booking.durationMinutes)}
          </Detail>
          <Detail label="Location">{booking.location === "home" ? booking.address : `${site.location.addressLine}`}</Detail>
          <Detail label="Email">{booking.email}</Detail>
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
          <WhatsApp width={16} height={16} /> Send to us on WhatsApp
        </a>
        <button type="button" onClick={onAgain} className={buttonClass("outline")}>
          Book another appointment
        </button>
      </div>
      <p className="mt-5 text-xs text-muted">Need to reschedule or cancel? Message us on WhatsApp at least 24 hours before.</p>
    </div>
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
