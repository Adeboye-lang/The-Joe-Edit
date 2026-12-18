"use client";

import { useMemo, useState } from "react";
import { HomeIcon, Mail, MapPin, Phone, WhatsApp } from "@/components/icons";
import { lagosNow, toMinutes } from "@/lib/booking/availability";
import type { Booking, BookingStatus } from "@/lib/booking/types";
import { formatDateLong, formatDuration, formatPrice, formatTime } from "@/lib/format";
import type { Api } from "./AdminApp";

type Filter = "upcoming" | "past" | "cancelled" | "all";

const statusStyle: Record<BookingStatus, string> = {
  confirmed: "bg-burgundy-50 text-burgundy-800",
  completed: "bg-gold-100 text-gold-600",
  cancelled: "bg-sand text-muted line-through",
};

function waLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "234" + digits.slice(1);
  return `https://wa.me/${digits}`;
}

export function BookingsManager({
  bookings,
  setBookings,
  api,
}: {
  bookings: Booking[];
  setBookings: (b: Booking[]) => void;
  api: Api;
}) {
  const [filter, setFilter] = useState<Filter>("upcoming");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const now = lagosNow();
  const isPast = (b: Booking) =>
    b.date < now.date || (b.date === now.date && toMinutes(b.time) + b.durationMinutes <= now.minutes);

  const stats = useMemo(() => {
    const active = bookings.filter((b) => b.status === "confirmed" && !isPast(b));
    return {
      today: bookings.filter((b) => b.date === now.date && b.status !== "cancelled").length,
      upcoming: active.length,
      value: active.reduce((sum, b) => sum + b.price, 0),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, now.date]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = bookings.filter((b) => {
      if (filter === "upcoming") return b.status !== "cancelled" && !isPast(b);
      if (filter === "past") return b.status !== "cancelled" && isPast(b);
      if (filter === "cancelled") return b.status === "cancelled";
      return true;
    });
    if (q) {
      list = list.filter((b) =>
        [b.name, b.phone, b.email, b.reference, b.serviceName].some((v) => v.toLowerCase().includes(q)),
      );
    }
    if (filter === "past") list = [...list].reverse();
    const groups = new Map<string, Booking[]>();
    for (const b of list) groups.set(b.date, [...(groups.get(b.date) ?? []), b]);
    return [...groups.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, filter, query, now.date, now.minutes]);

  async function setStatus(b: Booking, status: BookingStatus) {
    if (status === "cancelled" && !confirm(`Cancel ${b.name}'s ${b.serviceName} on ${formatDateLong(b.date)}? The slot will be released.`)) return;
    setBusyId(b.id);
    setMessage(null);
    try {
      const data = (await api(`/api/admin/bookings/${b.id}`, { method: "PATCH", body: JSON.stringify({ status }) })) as { booking: Booking };
      setBookings(bookings.map((x) => (x.id === b.id ? data.booking : x)));
      setMessage({ type: "ok", text: `Booking ${b.reference} marked ${status}.` });
    } catch (e) {
      setMessage({ type: "error", text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(b: Booking) {
    if (!confirm(`Permanently delete booking ${b.reference}? This cannot be undone.`)) return;
    setBusyId(b.id);
    setMessage(null);
    try {
      await api(`/api/admin/bookings/${b.id}`, { method: "DELETE" });
      setBookings(bookings.filter((x) => x.id !== b.id));
      setMessage({ type: "ok", text: `Booking ${b.reference} deleted.` });
    } catch (e) {
      setMessage({ type: "error", text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Today" value={String(stats.today)} />
        <Stat label="Upcoming confirmed" value={String(stats.upcoming)} />
        <Stat label="Upcoming value" value={formatPrice(stats.value)} />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(["upcoming", "past", "cancelled", "all"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full border px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${
                filter === f ? "border-burgundy-800 bg-burgundy-800 text-ivory" : "border-burgundy-900/15 text-muted hover:text-burgundy-800"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, reference…"
          className="input w-full py-2.5! sm:max-w-xs"
          aria-label="Search bookings"
        />
      </div>

      {message && (
        <p
          role="status"
          className={`mt-5 rounded-xl px-4 py-3 text-sm ${message.type === "ok" ? "bg-gold-100 text-burgundy-900" : "border border-burgundy-200 bg-burgundy-50 text-burgundy-800"}`}
        >
          {message.text}
        </p>
      )}

      <div className="mt-8 space-y-10">
        {visible.length === 0 && (
          <div className="rounded-[2rem] border border-dashed border-burgundy-900/15 p-14 text-center text-muted">No bookings to show.</div>
        )}
        {visible.map(([date, list]) => (
          <section key={date}>
            <h2 className="flex items-baseline gap-3 text-2xl text-burgundy-900">
              {formatDateLong(date)}
              {date === now.date && <span className="eyebrow">Today</span>}
            </h2>
            <div className="mt-4 space-y-3">
              {list.map((b) => (
                <article
                  key={b.id}
                  className={`grid gap-4 rounded-2xl bg-ivory p-5 ring-1 ring-burgundy-900/5 md:grid-cols-[7rem_1fr_auto] md:items-start ${
                    busyId === b.id ? "opacity-50" : ""
                  }`}
                >
                  <div>
                    <p className="font-display text-2xl text-burgundy-900">{formatTime(b.time)}</p>
                    <p className="text-xs text-muted">{formatDuration(b.durationMinutes)}</p>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink">{b.name}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-medium tracking-[0.12em] uppercase ${statusStyle[b.status]}`}>
                        {b.status}
                      </span>
                      <span className="font-mono text-xs text-muted">{b.reference}</span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-burgundy-800">
                      {b.location === "home" ? <HomeIcon width={14} height={14} /> : <MapPin width={14} height={14} />}
                      {b.serviceName} · {formatPrice(b.price, b.priceFrom)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                      <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1.5 hover:text-burgundy-800">
                        <Phone width={14} height={14} /> {b.phone}
                      </a>
                      <a href={waLink(b.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-burgundy-800">
                        <WhatsApp width={14} height={14} /> WhatsApp
                      </a>
                      <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1.5 break-all hover:text-burgundy-800">
                        <Mail width={14} height={14} /> {b.email}
                      </a>
                    </div>
                    {b.address && <p className="mt-2 text-sm text-ink/80">📍 {b.address}</p>}
                    {b.notes && <p className="mt-2 rounded-lg bg-sand/60 px-3 py-2 text-sm text-ink/80">“{b.notes}”</p>}
                  </div>
                  <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
                    {b.status === "confirmed" && (
                      <>
                        <ActionButton onClick={() => setStatus(b, "completed")} disabled={busyId === b.id}>
                          Mark completed
                        </ActionButton>
                        <ActionButton onClick={() => setStatus(b, "cancelled")} disabled={busyId === b.id} danger>
                          Cancel
                        </ActionButton>
                      </>
                    )}
                    {b.status !== "confirmed" && (
                      <ActionButton onClick={() => setStatus(b, "confirmed")} disabled={busyId === b.id}>
                        {b.status === "cancelled" ? "Restore" : "Mark confirmed"}
                      </ActionButton>
                    )}
                    {b.status === "cancelled" && (
                      <ActionButton onClick={() => remove(b)} disabled={busyId === b.id} danger>
                        Delete
                      </ActionButton>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-ivory p-6 ring-1 ring-burgundy-900/5">
      <p className="text-xs tracking-[0.16em] text-muted uppercase">{label}</p>
      <p className="mt-2 font-display text-4xl text-burgundy-900">{value}</p>
    </div>
  );
}

function ActionButton({ children, danger, ...props }: React.ComponentProps<"button"> & { danger?: boolean }) {
  return (
    <button
      type="button"
      className={`rounded-full border px-4 py-2 text-xs font-medium tracking-wide transition-colors disabled:opacity-40 ${
        danger
          ? "border-burgundy-200 text-burgundy-700 hover:bg-burgundy-700 hover:text-ivory"
          : "border-burgundy-900/15 text-burgundy-900 hover:border-burgundy-800 hover:bg-burgundy-800 hover:text-ivory"
      }`}
      {...props}
    >
      {children}
    </button>
  );
}
