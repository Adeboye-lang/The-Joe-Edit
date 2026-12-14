"use client";

import Image from "next/image";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { formatDuration, formatPrice } from "@/lib/format";
import { IMAGE_CHOICES, type Service } from "@/lib/services";
import type { Api } from "./AdminApp";

type Draft = {
  name: string;
  description: string;
  price: string;
  priceFrom: boolean;
  durationMinutes: string;
  location: "studio" | "home";
  image: string;
  active: boolean;
};

const blank: Draft = {
  name: "",
  description: "",
  price: "",
  priceFrom: false,
  durationMinutes: "60",
  location: "studio",
  image: IMAGE_CHOICES[0],
  active: true,
};

const toDraft = (s: Service): Draft => ({
  name: s.name,
  description: s.description,
  price: String(s.price),
  priceFrom: Boolean(s.priceFrom),
  durationMinutes: String(s.durationMinutes),
  location: s.location,
  image: s.image,
  active: s.active !== false,
});

const toBody = (d: Draft) =>
  JSON.stringify({ ...d, price: Number(d.price.replace(/[,\s₦]/g, "")), durationMinutes: Number(d.durationMinutes) });

/** Dashboard: edit names, prices, descriptions, durations and photos of every service. */
export function ServicesManager({ services, setServices, api }: { services: Service[]; setServices: (s: Service[]) => void; api: Api }) {
  const [editing, setEditing] = useState<string | null>(null); // service id, "new", or null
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

  const save = (id: string | null, d: Draft) =>
    run(async () => {
      if (id) {
        const data = (await api(`/api/admin/services/${id}`, { method: "PATCH", body: toBody(d) })) as { service: Service };
        setServices(services.map((s) => (s.id === id ? data.service : s)));
      } else {
        const data = (await api("/api/admin/services", { method: "POST", body: toBody(d) })) as { service: Service };
        setServices([...services, data.service]);
      }
      setEditing(null);
    }, "Saved. The website now shows this change.");

  const remove = (s: Service) => {
    if (!confirm(`Delete "${s.name}"? Existing bookings keep their details. To hide it for now instead, untick "Show on website".`)) return;
    run(async () => {
      await api(`/api/admin/services/${s.id}`, { method: "DELETE" });
      setServices(services.filter((x) => x.id !== s.id));
    }, "Service deleted.");
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...services];
    const [item] = next.splice(index, 1);
    next.splice(index + dir, 0, item);
    run(async () => {
      const data = (await api("/api/admin/services", { method: "PUT", body: JSON.stringify({ ids: next.map((s) => s.id) }) })) as {
        services: Service[];
      };
      setServices(data.services);
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl text-ink">Services & prices</h2>
          <p className="mt-1 text-sm text-muted">Changes show on the website and booking form as soon as you save.</p>
        </div>
        {editing !== "new" && (
          <Button onClick={() => setEditing("new")} disabled={busy}>
            + Add a service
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
          <ServiceForm initial={blank} busy={busy} onCancel={() => setEditing(null)} onSave={(d) => save(null, d)} title="New service" />
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {services.map((s, i) =>
          editing === s.id ? (
            <li key={s.id}>
              <ServiceForm initial={toDraft(s)} busy={busy} onCancel={() => setEditing(null)} onSave={(d) => save(s.id, d)} title={`Edit ${s.name}`} />
            </li>
          ) : (
            <li key={s.id} className={`card flex flex-wrap items-center gap-4 p-4 ${s.active === false ? "opacity-60" : ""}`}>
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-lilac-100">
                <Image src={s.image} alt="" fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">
                  {s.name}
                  {s.active === false && <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-xs text-muted">Hidden</span>}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  <span className="font-semibold text-burgundy-800">{formatPrice(s.price, s.priceFrom)}</span> · {formatDuration(s.durationMinutes)} ·{" "}
                  {s.location === "home" ? "Home service" : "Studio"}
                </p>
              </div>
              <div className="flex w-full items-center justify-end gap-1 sm:w-auto">
                <IconBtn label="Move up" disabled={busy || i === 0} onClick={() => move(i, -1)}>
                  ↑
                </IconBtn>
                <IconBtn label="Move down" disabled={busy || i === services.length - 1} onClick={() => move(i, 1)}>
                  ↓
                </IconBtn>
                <button type="button" onClick={() => setEditing(s.id)} disabled={busy} className="rounded-full px-4 py-2 text-sm font-medium text-burgundy-800 hover:bg-burgundy-50">
                  Edit
                </button>
                <button type="button" onClick={() => remove(s)} disabled={busy} className="rounded-full px-3 py-2 text-sm text-muted hover:bg-sand hover:text-burgundy-800">
                  Delete
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
      {services.length === 0 && <p className="mt-6 text-sm text-muted">No services yet. Add your first one above.</p>}
    </div>
  );
}

function IconBtn({ label, children, ...props }: { label: string; children: ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} className="grid size-9 place-items-center rounded-full text-muted hover:bg-sand disabled:opacity-30" {...props}>
      {children}
    </button>
  );
}

function ServiceForm({
  initial,
  busy,
  title,
  onSave,
  onCancel,
}: {
  initial: Draft;
  busy: boolean;
  title: string;
  onSave: (d: Draft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  function submit(e: FormEvent) {
    e.preventDefault();
    onSave(d);
  }

  return (
    <form onSubmit={submit} className="card space-y-4 border-gold-400/50! p-5 sm:p-6">
      <p className="font-display text-xl text-ink">{title}</p>
      <AdminField label="Service name">
        <input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={80} required />
      </AdminField>
      <AdminField label="Description">
        <textarea className="input min-h-20" value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={400} required />
      </AdminField>
      <div className="grid gap-4 sm:grid-cols-3">
        <AdminField label="Price (₦)">
          <input className="input" inputMode="numeric" value={d.price} onChange={(e) => set("price", e.target.value)} placeholder="15000" required />
        </AdminField>
        <AdminField label="Duration (minutes)">
          <input className="input" type="number" min={15} max={600} step={15} value={d.durationMinutes} onChange={(e) => set("durationMinutes", e.target.value)} required />
        </AdminField>
        <AdminField label="Where">
          <select className="input" value={d.location} onChange={(e) => set("location", e.target.value as Draft["location"])}>
            <option value="studio">At the studio</option>
            <option value="home">Home service</option>
          </select>
        </AdminField>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" className="size-4 accent-burgundy-800" checked={d.priceFrom} onChange={(e) => set("priceFrom", e.target.checked)} />
          Show as &ldquo;From&rdquo; price
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" className="size-4 accent-burgundy-800" checked={d.active} onChange={(e) => set("active", e.target.checked)} />
          Show on website
        </label>
      </div>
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

export function AdminField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm text-ink/80">{label}</span>
      {children}
    </label>
  );
}

export function ImagePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-ink/80">Photo</legend>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
        {IMAGE_CHOICES.map((src) => (
          <button
            key={src}
            type="button"
            onClick={() => onChange(src)}
            aria-pressed={value === src}
            aria-label={src.split("/").pop()}
            className={`relative aspect-square overflow-hidden rounded-lg ring-2 transition ${value === src ? "ring-burgundy-700" : "ring-transparent hover:ring-burgundy-200"}`}
          >
            <Image src={src} alt="" fill sizes="64px" className="object-cover" />
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">To use your own photos, add them to the public/images folder and they can be added to this list.</p>
    </fieldset>
  );
}
