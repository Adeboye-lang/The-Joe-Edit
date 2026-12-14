"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Mail, Phone, WhatsApp } from "@/components/icons";
import { sessionDates, type AcademyClass, type ClassEnrolment, type ClassSession, type EnrolmentStatus } from "@/lib/academy";
import { formatDateShort, formatPrice, formatTime } from "@/lib/format";
import { IMAGE_CHOICES } from "@/lib/services";
import type { Api } from "./AdminApp";
import { AdminField, ImagePicker } from "./ServicesManager";

type ClassDraft = { title: string; level: string; description: string; image: string; format: string; duration: string; fee: string; active: boolean };

const blankClass: ClassDraft = {
  title: "",
  level: "",
  description: "",
  image: IMAGE_CHOICES[8],
  format: "In person",
  duration: "",
  fee: "",
  active: true,
};

const toDraft = (c: AcademyClass): ClassDraft => ({
  title: c.title,
  level: c.level,
  description: c.description,
  image: c.image,
  format: c.format,
  duration: c.duration,
  fee: c.fee === null ? "" : String(c.fee),
  active: c.active,
});

const classBody = (d: ClassDraft) => JSON.stringify({ ...d, fee: d.fee.trim() === "" ? null : Number(d.fee.replace(/[,\s₦]/g, "")) });

const statusStyle: Record<EnrolmentStatus, string> = {
  confirmed: "bg-burgundy-800 text-ivory",
  attended: "bg-gold-100 text-gold-600",
  cancelled: "bg-sand text-muted line-through",
};

function waLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "234" + digits.slice(1);
  return `https://wa.me/${digits}`;
}

/** Dashboard: Nail Academy classes, their dates/times/seats, and seat bookings. */
export function AcademyManager({
  classes,
  setClasses,
  enrolments,
  setEnrolments,
  api,
}: {
  classes: AcademyClass[];
  setClasses: (c: AcademyClass[]) => void;
  enrolments: ClassEnrolment[];
  setEnrolments: (e: ClassEnrolment[]) => void;
  api: Api;
}) {
  const [editing, setEditing] = useState<string | null>(null); // class id | "new"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(fn: () => Promise<void>, done?: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (done) setNotice(done);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const replace = (c: AcademyClass) => setClasses(classes.some((x) => x.id === c.id) ? classes.map((x) => (x.id === c.id ? c : x)) : [...classes, c]);

  const saveClass = (id: string | null, d: ClassDraft) =>
    run(async () => {
      const data = (await api(id ? `/api/admin/classes/${id}` : "/api/admin/classes", {
        method: id ? "PATCH" : "POST",
        body: classBody(d),
      })) as { class: AcademyClass };
      replace(data.class);
      setEditing(null);
    }, "Saved. The Academy page now shows this change.");

  const removeClass = (c: AcademyClass) => {
    if (!confirm(`Delete "${c.title}" and all its dates? Seat bookings already made are kept below.`)) return;
    run(async () => {
      await api(`/api/admin/classes/${c.id}`, { method: "DELETE" });
      setClasses(classes.filter((x) => x.id !== c.id));
    }, "Class deleted.");
  };

  const addSession = (classId: string, body: Record<string, unknown>) =>
    run(async () => {
      const data = (await api(`/api/admin/classes/${classId}/sessions`, { method: "POST", body: JSON.stringify(body) })) as { class: AcademyClass };
      replace(data.class);
    }, "Date added. Students can now book it on the Academy page.");

  const removeSession = (s: ClassSession) => {
    const msg = s.seatsTaken
      ? `This date has ${s.seatsTaken} booked seat(s). Delete it anyway? Their details stay in Seat bookings below so you can contact them.`
      : "Delete this class date?";
    if (!confirm(msg)) return;
    run(async () => {
      const data = (await api(`/api/admin/sessions/${s.id}`, { method: "DELETE" })) as { class: AcademyClass };
      replace(data.class);
    }, "Date removed.");
  };

  const setStatus = (e: ClassEnrolment, status: EnrolmentStatus) =>
    run(async () => {
      const data = (await api(`/api/admin/enrolments/${e.id}`, { method: "PATCH", body: JSON.stringify({ status }) })) as { enrolment: ClassEnrolment };
      setEnrolments(enrolments.map((x) => (x.id === e.id ? data.enrolment : x)));
      // Seat counts change when a seat is cancelled or restored.
      const fresh = (await api("/api/admin/classes")) as { classes: AcademyClass[] };
      setClasses(fresh.classes);
    });

  const removeEnrolment = (e: ClassEnrolment) => {
    if (!confirm(`Delete the seat booking for ${e.name}?`)) return;
    run(async () => {
      await api(`/api/admin/enrolments/${e.id}`, { method: "DELETE" });
      setEnrolments(enrolments.filter((x) => x.id !== e.id));
      const fresh = (await api("/api/admin/classes")) as { classes: AcademyClass[] };
      setClasses(fresh.classes);
    });
  };

  return (
    <div className="space-y-12">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl text-ink">Academy classes</h2>
            <p className="mt-1 text-sm text-muted">Add classes and their dates. Each date shows on the Academy page for students to book a seat.</p>
          </div>
          {editing !== "new" && (
            <Button onClick={() => setEditing("new")} disabled={busy}>
              + Add a class
            </Button>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800">
            {error}
          </p>
        )}
        {notice && <p className="mt-5 rounded-xl bg-gold-100 px-4 py-3 text-sm text-ink">{notice}</p>}

        {editing === "new" && (
          <div className="mt-6">
            <ClassForm initial={blankClass} busy={busy} title="New class" onCancel={() => setEditing(null)} onSave={(d) => saveClass(null, d)} />
          </div>
        )}

        <div className="mt-6 space-y-5">
          {classes.map((c) =>
            editing === c.id ? (
              <ClassForm key={c.id} initial={toDraft(c)} busy={busy} title={`Edit ${c.title}`} onCancel={() => setEditing(null)} onSave={(d) => saveClass(c.id, d)} />
            ) : (
              <article key={c.id} className={`card overflow-hidden ${c.active ? "" : "opacity-70"}`}>
                <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-lilac-100">
                    <Image src={c.image} alt="" fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg text-ink">
                      {c.title}
                      {!c.active && <span className="ml-2 rounded-full bg-sand px-2 py-0.5 font-sans text-xs text-muted">Hidden</span>}
                    </p>
                    <p className="text-sm text-muted">
                      {[c.level, c.duration, c.format].filter(Boolean).join(" · ")} ·{" "}
                      <span className="font-semibold text-burgundy-800">{c.fee === null ? "Fee on enquiry" : formatPrice(c.fee)}</span>
                    </p>
                  </div>
                  <div className="flex w-full justify-end gap-1 sm:w-auto">
                    <button type="button" onClick={() => setEditing(c.id)} disabled={busy} className="rounded-full px-4 py-2 text-sm font-medium text-burgundy-800 hover:bg-burgundy-50">
                      Edit
                    </button>
                    <button type="button" onClick={() => removeClass(c)} disabled={busy} className="rounded-full px-3 py-2 text-sm text-muted hover:bg-sand hover:text-burgundy-800">
                      Delete
                    </button>
                  </div>
                </div>

                <div className="border-t border-burgundy-900/8 bg-cream/60 p-4 sm:p-5">
                  <p className="text-sm font-semibold text-ink">Dates & times</p>
                  {c.sessions.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">No dates yet. Students will see &ldquo;Dates coming soon&rdquo; and can send an enquiry.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {c.sessions.map((s) => {
                        const left = s.seats - s.seatsTaken;
                        return (
                          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-3.5 py-2.5 text-sm ring-1 ring-burgundy-900/8">
                            <span className="text-ink">
                              {sessionDates(s, formatDateShort)} · {formatTime(s.startTime)}
                              {s.endTime ? ` to ${formatTime(s.endTime)}` : ""}
                              {s.note ? <span className="text-muted"> · {s.note}</span> : null}
                            </span>
                            <span className="flex items-center gap-3">
                              <span className={`rounded-full px-2.5 py-0.5 text-xs ${left <= 0 ? "bg-burgundy-800 text-ivory" : "bg-lilac-100 text-burgundy-900"}`}>
                                {s.seatsTaken}/{s.seats} booked{left <= 0 ? " · Full" : ""}
                              </span>
                              <button type="button" onClick={() => removeSession(s)} disabled={busy} className="text-xs text-muted hover:text-burgundy-800">
                                Remove
                              </button>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <SessionForm busy={busy} onAdd={(b) => addSession(c.id, b)} />
                </div>
              </article>
            ),
          )}
          {classes.length === 0 && <p className="text-sm text-muted">No classes yet. Add your first one above.</p>}
        </div>
      </section>

      <section>
        <h2 className="text-2xl text-ink">Seat bookings</h2>
        <p className="mt-1 text-sm text-muted">Students who booked a class date on the website.</p>
        {enrolments.length === 0 ? (
          <p className="card mt-5 p-6 text-sm text-muted">No seat bookings yet.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {enrolments.map((e) => (
              <li key={e.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">
                      {e.name} <span className="ml-1 font-mono text-xs text-muted">{e.reference}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      {e.classTitle} · {sessionDates(e, formatDateShort)} · {formatTime(e.startTime)} · {e.experience}
                    </p>
                    {e.message && <p className="mt-2 text-sm text-ink/80">&ldquo;{e.message}&rdquo;</p>}
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1.5 text-burgundy-800 hover:underline">
                        <Phone width={14} height={14} /> {e.phone}
                      </a>
                      <a href={waLink(e.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-burgundy-800 hover:underline">
                        <WhatsApp width={14} height={14} /> WhatsApp
                      </a>
                      <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1.5 break-all text-burgundy-800 hover:underline">
                        <Mail width={14} height={14} /> {e.email}
                      </a>
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${statusStyle[e.status]}`}>{e.status}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {(["confirmed", "attended", "cancelled"] as const)
                    .filter((s) => s !== e.status)
                    .map((s) => (
                      <button key={s} type="button" disabled={busy} onClick={() => setStatus(e, s)} className="rounded-full border border-burgundy-900/15 px-3 py-1.5 text-ink hover:border-burgundy-700">
                        {s === "confirmed" ? (e.status === "cancelled" ? "Restore" : "Mark confirmed") : s === "attended" ? "Mark attended" : "Cancel seat"}
                      </button>
                    ))}
                  <button type="button" disabled={busy} onClick={() => removeEnrolment(e)} className="rounded-full px-3 py-1.5 text-muted hover:text-burgundy-800">
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SessionForm({ busy, onAdd }: { busy: boolean; onAdd: (body: Record<string, unknown>) => void }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState({ date: "", endDate: "", startTime: "10:00", endTime: "", seats: "6", note: "" });
  const set = (k: keyof typeof d, v: string) => setD((x) => ({ ...x, [k]: v }));

  function submit(e: FormEvent) {
    e.preventDefault();
    onAdd({ ...d, seats: Number(d.seats) });
    setD((x) => ({ ...x, date: "", endDate: "", note: "" }));
  }

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 text-sm font-medium text-burgundy-800 hover:underline">
        + Add a date
      </button>
    );

  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl bg-white p-4 ring-1 ring-burgundy-900/8 sm:grid-cols-3">
      <AdminField label="Start date *">
        <input type="date" className="input" value={d.date} onChange={(e) => set("date", e.target.value)} required />
      </AdminField>
      <AdminField label="Last day (multi-day classes)">
        <input type="date" className="input" value={d.endDate} min={d.date} onChange={(e) => set("endDate", e.target.value)} />
      </AdminField>
      <AdminField label="Seats *">
        <input type="number" className="input" min={1} max={500} value={d.seats} onChange={(e) => set("seats", e.target.value)} required />
      </AdminField>
      <AdminField label="Start time *">
        <input type="time" className="input" value={d.startTime} onChange={(e) => set("startTime", e.target.value)} required />
      </AdminField>
      <AdminField label="End time">
        <input type="time" className="input" value={d.endTime} onChange={(e) => set("endTime", e.target.value)} />
      </AdminField>
      <AdminField label="Note (optional)">
        <input className="input" value={d.note} maxLength={140} onChange={(e) => set("note", e.target.value)} placeholder="e.g. Weekend class" />
      </AdminField>
      <div className="flex justify-end gap-2 sm:col-span-3">
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm text-muted hover:bg-sand">
          Close
        </button>
        <Button type="submit" disabled={busy} className="px-5! py-2.5!">
          Add date
        </Button>
      </div>
    </form>
  );
}

function ClassForm({
  initial,
  busy,
  title,
  onSave,
  onCancel,
}: {
  initial: ClassDraft;
  busy: boolean;
  title: string;
  onSave: (d: ClassDraft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState(initial);
  const set = <K extends keyof ClassDraft>(k: K, v: ClassDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
      className="card space-y-4 border-gold-400/50! p-5 sm:p-6"
    >
      <p className="font-display text-xl text-ink">{title}</p>
      <AdminField label="Class name">
        <input className="input" value={d.title} onChange={(e) => set("title", e.target.value)} maxLength={100} required />
      </AdminField>
      <AdminField label="Description">
        <textarea className="input min-h-20" value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={600} required />
      </AdminField>
      <div className="grid gap-4 sm:grid-cols-4">
        <AdminField label="Fee (₦, empty = on enquiry)">
          <input className="input" inputMode="numeric" value={d.fee} onChange={(e) => set("fee", e.target.value)} placeholder="150000" />
        </AdminField>
        <AdminField label="Length">
          <input className="input" value={d.duration} onChange={(e) => set("duration", e.target.value)} placeholder="e.g. 3 days" maxLength={40} />
        </AdminField>
        <AdminField label="Level">
          <input className="input" value={d.level} onChange={(e) => set("level", e.target.value)} placeholder="e.g. Beginner" maxLength={40} />
        </AdminField>
        <AdminField label="Format">
          <input className="input" value={d.format} onChange={(e) => set("format", e.target.value)} placeholder="In person" maxLength={40} />
        </AdminField>
      </div>
      <label className="inline-flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" className="size-4 accent-burgundy-800" checked={d.active} onChange={(e) => set("active", e.target.checked)} />
        Show on website
      </label>
      <ImagePicker value={d.image} onChange={(v) => set("image", v)} />
      <div className="flex flex-wrap justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="rounded-full px-5 py-2.5 text-sm text-muted hover:bg-sand">
          Cancel
        </button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
