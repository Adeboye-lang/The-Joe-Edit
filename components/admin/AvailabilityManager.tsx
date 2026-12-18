"use client";

import { useEffect, useMemo, useState } from "react";
import { MonthCalendar, type DayInfo } from "@/components/booking/MonthCalendar";
import { Button } from "@/components/Button";
import { dayOfWeek, fromMinutes, lagosNow, toMinutes } from "@/lib/booking/availability";
import type { AvailabilitySettings, Booking } from "@/lib/booking/types";
import { formatDateLong, formatTime } from "@/lib/format";
import type { Api } from "./AdminApp";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// Show Monday first
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function AvailabilityManager({
  settings,
  setSettings,
  bookings,
  api,
}: {
  settings: AvailabilitySettings;
  setSettings: (s: AvailabilitySettings) => void;
  bookings: Booking[];
  api: Api;
}) {
  const [draft, setDraft] = useState<AvailabilitySettings>(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [month, setMonth] = useState(() => lagosNow().date.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const today = lagosNow().date;

  // Re-sync the draft whenever fresh settings arrive from the server.
  const [synced, setSynced] = useState(settings);
  if (synced !== settings) {
    setSynced(settings);
    setDraft(settings);
  }
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const activeBookings = useMemo(() => bookings.filter((b) => b.status !== "cancelled"), [bookings]);

  const dayInfo = (date: string): DayInfo => {
    const override = (draft.dateOverrides ?? []).find((o) => o.date === date);
    const blocked = draft.blockedDates.includes(date) || (override ? !override.open : false);
    const open = override ? override.open : draft.weeklyHours[dayOfWeek(date)]?.open;
    const hasBookings = activeBookings.some((b) => b.date === date);
    const hasBlockedSlots = draft.blockedSlots.some((s) => s.date === date);
    return {
      disabled: date < today,
      variant: blocked ? "blocked" : date < today ? "unavailable" : open ? "open" : "closed",
      dot: hasBookings || hasBlockedSlots || !!override,
    };
  };

  function updateDay(dow: number, patch: Partial<AvailabilitySettings["weeklyHours"][number]>) {
    setDraft((d) => ({ ...d, weeklyHours: d.weeklyHours.map((h, i) => (i === dow ? { ...h, ...patch } : h)) }));
  }

  function toggleDate(date: string) {
    setDraft((d) => ({
      ...d,
      blockedDates: d.blockedDates.includes(date) ? d.blockedDates.filter((x) => x !== date) : [...d.blockedDates, date].sort(),
    }));
  }

  function toggleCustomHours(date: string) {
    setDraft((d) => {
      const overrides = d.dateOverrides ?? [];
      const exists = overrides.some((o) => o.date === date);
      if (exists) {
        return { ...d, dateOverrides: overrides.filter((o) => o.date !== date) };
      }
      const weekly = d.weeklyHours[dayOfWeek(date)];
      const next = {
        date,
        open: true,
        start: weekly?.open ? weekly.start : "10:00",
        end: weekly?.open ? weekly.end : "17:00",
      };
      return {
        ...d,
        blockedDates: d.blockedDates.filter((x) => x !== date),
        dateOverrides: [...overrides, next].sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  }

  function updateCustomHours(date: string, patch: { start?: string; end?: string }) {
    setDraft((d) => ({
      ...d,
      dateOverrides: (d.dateOverrides ?? []).map((o) => (o.date === date ? { ...o, ...patch } : o)),
    }));
  }

  function toggleSlot(date: string, time: string) {
    setDraft((d) => {
      const exists = d.blockedSlots.some((s) => s.date === date && s.time === time);
      return {
        ...d,
        blockedSlots: exists
          ? d.blockedSlots.filter((s) => !(s.date === date && s.time === time))
          : [...d.blockedSlots, { date, time }],
      };
    });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      // Drop blocks and overrides in the past to keep the data tidy.
      const payload = {
        ...draft,
        blockedDates: draft.blockedDates.filter((d) => d >= today),
        blockedSlots: draft.blockedSlots.filter((s) => s.date >= today),
        dateOverrides: (draft.dateOverrides ?? []).filter((o) => o.date >= today),
      };
      const data = (await api("/api/admin/settings", { method: "PUT", body: JSON.stringify(payload) })) as {
        settings: AvailabilitySettings;
      };
      setSettings(data.settings);
      setMessage({ type: "ok", text: "Availability saved. Clients will see the changes immediately." });
    } catch (e) {
      setMessage({ type: "error", text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  // Start times for the selected day (based on date override or weekly hours + interval)
  const dayDetail = useMemo(() => {
    if (!selected) return null;
    const override = (draft.dateOverrides ?? []).find((o) => o.date === selected);
    const weekly = draft.weeklyHours[dayOfWeek(selected)];
    const hours = override ?? weekly;
    const times: string[] = [];
    if (hours.open) {
      for (let t = toMinutes(hours.start); t < toMinutes(hours.end); t += Math.max(15, draft.slotInterval)) times.push(fromMinutes(t));
    }
    const dayBookings = activeBookings.filter((b) => b.date === selected).sort((a, b) => a.time.localeCompare(b.time));
    const bookedAt = (t: string) =>
      dayBookings.find((b) => {
        const s = toMinutes(b.time);
        return toMinutes(t) >= s && toMinutes(t) < s + b.durationMinutes;
      });
    return { hours, override, weekly, times, dayBookings, bookedAt };
  }, [selected, draft, activeBookings]);

  return (
    <div className="space-y-8">
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setDraft(settings)} message={message} />

      <div className="grid gap-8 xl:grid-cols-2">
        {/* Weekly hours */}
        <section className="rounded-[2rem] bg-ivory p-5 ring-1 sm:p-7 ring-burgundy-900/5">
          <h2 className="text-3xl text-burgundy-900">Weekly opening hours</h2>
          <p className="mt-1 text-sm text-muted">Clients can only book within these hours.</p>
          <div className="mt-6 divide-y divide-burgundy-900/5">
            {DAY_ORDER.map((dow) => {
              const h = draft.weeklyHours[dow];
              return (
                <div key={dow} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <label className="flex items-center gap-3 sm:w-36">
                    <input
                      type="checkbox"
                      checked={h.open}
                      onChange={(e) => updateDay(dow, { open: e.target.checked })}
                      className="size-4 accent-burgundy-800"
                    />
                    <span className={h.open ? "text-ink" : "text-muted"}>{DAY_NAMES[dow]}</span>
                  </label>
                  {h.open ? (
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm sm:flex">
                      <input type="time" step={900} value={h.start} onChange={(e) => updateDay(dow, { start: e.target.value })} className="input min-w-0 px-3! py-2! sm:w-36" aria-label={`${DAY_NAMES[dow]} opening time`} />
                      <span className="text-muted">to</span>
                      <input type="time" step={900} value={h.end} onChange={(e) => updateDay(dow, { end: e.target.value })} className="input min-w-0 px-3! py-2! sm:w-36" aria-label={`${DAY_NAMES[dow]} closing time`} />
                    </div>
                  ) : (
                    <span className="text-sm text-muted">Closed</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Booking rules */}
        <section className="rounded-[2rem] bg-ivory p-5 ring-1 sm:p-7 ring-burgundy-900/5">
          <h2 className="text-3xl text-burgundy-900">Booking rules</h2>
          <p className="mt-1 text-sm text-muted">Fine-tune how appointment times are offered.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <NumberField label="Start times every" suffix="min" value={draft.slotInterval} min={15} max={240} step={15} onChange={(v) => setDraft({ ...draft, slotInterval: v })} hint="e.g. 30 → 9:00, 9:30, 10:00…" />
            <NumberField label="Break after each client" suffix="min" value={draft.bufferMinutes} min={0} max={120} step={5} onChange={(v) => setDraft({ ...draft, bufferMinutes: v })} hint="Clean-up / travel time" />
            <NumberField label="Minimum notice" suffix="hrs" value={draft.leadTimeMinutes / 60} min={0} max={72} step={1} onChange={(v) => setDraft({ ...draft, leadTimeMinutes: Math.round(v * 60) })} hint="For same-day bookings" />
            <NumberField label="Bookable up to" suffix="days ahead" value={draft.maxAdvanceDays} min={1} max={365} step={1} onChange={(v) => setDraft({ ...draft, maxAdvanceDays: v })} />
          </div>
        </section>
      </div>

      {/* Calendar overrides */}
      <section className="rounded-[2rem] bg-ivory p-5 ring-1 sm:p-7 ring-burgundy-900/5">
        <h2 className="text-3xl text-burgundy-900">Days off & blocked times</h2>
        <p className="mt-1 text-sm text-muted">
          Select a date to close the whole day or block individual times (e.g. bookings taken on WhatsApp, breaks, holidays).
        </p>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,24rem)_1fr]">
          <div>
            <MonthCalendar month={month} onMonthChange={setMonth} selected={selected} onSelect={setSelected} dayInfo={dayInfo} today={today} canGoPrev={month > today.slice(0, 7)} />
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-full bg-burgundy-100" /> Day off
              </span>
              <span className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-gold-500" /> Bookings / blocks
              </span>
            </div>
          </div>

          <div>
            {!selected || !dayDetail ? (
              <div className="grid h-full min-h-48 place-items-center rounded-2xl border border-dashed border-burgundy-900/15 p-8 text-center text-muted">
                Select a date on the calendar.
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="font-display text-2xl text-burgundy-900">{formatDateLong(selected)}</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!!dayDetail.override}
                        onChange={() => toggleCustomHours(selected)}
                        className="size-4 accent-burgundy-800"
                      />
                      Custom hours
                    </label>
                    {(dayDetail.hours.open || draft.blockedDates.includes(selected)) && (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={draft.blockedDates.includes(selected)} onChange={() => toggleDate(selected)} className="size-4 accent-burgundy-800" />
                        Close this whole day
                      </label>
                    )}
                  </div>
                </div>

                {dayDetail.override && !draft.blockedDates.includes(selected) && (
                  <div className="mt-4 flex flex-col gap-2.5 rounded-2xl bg-lilac-50 px-4 py-3 text-sm ring-1 ring-burgundy-900/8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                    <span className="font-medium text-burgundy-900">Hours for this date:</span>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:flex">
                      <input
                        type="time"
                        step={900}
                        value={dayDetail.override.start}
                        onChange={(e) => updateCustomHours(selected, { start: e.target.value })}
                        className="input min-w-0 px-3! py-1.5! sm:w-32"
                        aria-label="Custom opening time"
                      />
                      <span className="text-muted">to</span>
                      <input
                        type="time"
                        step={900}
                        value={dayDetail.override.end}
                        onChange={(e) => updateCustomHours(selected, { end: e.target.value })}
                        className="input min-w-0 px-3! py-1.5! sm:w-32"
                        aria-label="Custom closing time"
                      />
                    </div>
                  </div>
                )}

                {draft.blockedDates.includes(selected) ? (
                  <p className="mt-4 rounded-xl bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800">Closed. No times will be offered to clients on this day.</p>
                ) : !dayDetail.hours.open ? (
                  <p className="mt-4 text-muted">This is a regular closed day. Tick &ldquo;Custom hours&rdquo; above to open just this date, or turn it on in weekly hours.</p>
                ) : (
                  <>
                    <p className="mt-4 text-sm text-muted">Tap a time to block or unblock it.</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-6">
                      {dayDetail.times.map((t) => {
                        const booked = dayDetail.bookedAt(t);
                        const blocked = draft.blockedSlots.some((s) => s.date === selected && s.time === t);
                        return (
                          <button
                            key={t}
                            type="button"
                            disabled={!!booked}
                            onClick={() => toggleSlot(selected, t)}
                            title={booked ? `Booked: ${booked.name}` : blocked ? "Blocked, click to unblock" : "Open, click to block"}
                            className={`rounded-xl border px-2 py-2.5 text-sm transition-colors ${
                              booked
                                ? "cursor-not-allowed border-gold-300 bg-gold-100 text-gold-600"
                                : blocked
                                  ? "border-burgundy-700 bg-burgundy-700 text-ivory"
                                  : "border-burgundy-900/15 text-burgundy-900 hover:border-burgundy-800"
                            }`}
                          >
                            {formatTime(t)}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                      <span className="flex items-center gap-2"><span className="size-3 rounded border border-burgundy-900/20" /> Open</span>
                      <span className="flex items-center gap-2"><span className="size-3 rounded bg-burgundy-700" /> Blocked</span>
                      <span className="flex items-center gap-2"><span className="size-3 rounded bg-gold-100 ring-1 ring-gold-300" /> Booked</span>
                    </div>
                  </>
                )}

                {dayDetail.dayBookings.length > 0 && (
                  <div className="mt-6 border-t border-burgundy-900/5 pt-5">
                    <p className="text-xs tracking-[0.14em] text-muted uppercase">Bookings this day</p>
                    <ul className="mt-3 space-y-2 text-sm">
                      {dayDetail.dayBookings.map((b) => (
                        <li key={b.id} className="flex flex-wrap gap-x-3">
                          <span className="w-20 font-medium text-burgundy-900">{formatTime(b.time)}</span>
                          <span>{b.name}</span>
                          <span className="text-muted">· {b.serviceName}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setDraft(settings)} />
    </div>
  );
}

function SaveBar({
  dirty,
  saving,
  onSave,
  onReset,
  message,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
  message?: { type: "ok" | "error"; text: string } | null;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p
        role="status"
        className={`text-sm ${message?.type === "error" ? "text-burgundy-700" : dirty ? "text-gold-600" : "text-muted"}`}
      >
        {message?.text ?? (dirty ? "You have unsaved changes." : "All changes saved.")}
      </p>
      <div className="flex gap-3">
        {dirty && (
          <button type="button" onClick={onReset} className="rounded-full px-4 py-2 text-sm text-muted hover:text-burgundy-800">
            Discard
          </button>
        )}
        <Button onClick={onSave} disabled={!dirty || saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}

function NumberField({
  label,
  suffix,
  value,
  onChange,
  min,
  max,
  step,
  hint,
}: {
  label: string;
  suffix: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-medium tracking-[0.12em] text-burgundy-900 uppercase">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          className="input w-28"
          value={Number.isFinite(value) ? value : ""}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className="text-sm text-muted">{suffix}</span>
      </span>
      {hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
