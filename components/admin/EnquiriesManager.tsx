"use client";

import { useState } from "react";
import { Mail, Phone, WhatsApp } from "@/components/icons";
import { programmeTitle, type Enquiry, type EnquiryStatus } from "@/lib/academy";
import type { Api } from "./AdminApp";

const statusStyle: Record<EnquiryStatus, string> = {
  new: "bg-lilac-200 text-burgundy-900",
  contacted: "bg-gold-100 text-gold-600",
  enrolled: "bg-burgundy-800 text-ivory",
};

function waLink(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "234" + digits.slice(1);
  return `https://wa.me/${digits}`;
}

export function EnquiriesManager({
  enquiries,
  setEnquiries,
  api,
}: {
  enquiries: Enquiry[];
  setEnquiries: (e: Enquiry[]) => void;
  api: Api;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(e: Enquiry, status: EnquiryStatus) {
    setBusyId(e.id);
    setError(null);
    try {
      const data = (await api(`/api/admin/enquiries/${e.id}`, { method: "PATCH", body: JSON.stringify({ status }) })) as { enquiry: Enquiry };
      setEnquiries(enquiries.map((x) => (x.id === e.id ? data.enquiry : x)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(e: Enquiry) {
    if (!confirm(`Delete the enquiry from ${e.name}?`)) return;
    setBusyId(e.id);
    setError(null);
    try {
      await api(`/api/admin/enquiries/${e.id}`, { method: "DELETE" });
      setEnquiries(enquiries.filter((x) => x.id !== e.id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <p className="text-muted">Nail Academy enrolment enquiries submitted from the website.</p>
      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-sm text-burgundy-800">
          {error}
        </p>
      )}
      <div className="mt-6 space-y-3">
        {enquiries.length === 0 && (
          <div className="rounded-[2rem] border border-dashed border-burgundy-900/15 p-14 text-center text-muted">No enquiries yet.</div>
        )}
        {enquiries.map((e) => (
          <article key={e.id} className={`grid gap-4 rounded-2xl bg-ivory p-5 ring-1 ring-burgundy-900/5 md:grid-cols-[1fr_auto] ${busyId === e.id ? "opacity-50" : ""}`}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-ink">{e.name}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-medium tracking-[0.12em] uppercase ${statusStyle[e.status]}`}>{e.status}</span>
                <span className="text-xs text-muted">
                  {new Date(e.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })}
                </span>
              </div>
              <p className="mt-1 text-sm text-burgundy-800">
                {programmeTitle(e.programme)} · {e.experience}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1.5 hover:text-burgundy-800">
                  <Phone width={14} height={14} /> {e.phone}
                </a>
                <a href={waLink(e.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-burgundy-800">
                  <WhatsApp width={14} height={14} /> WhatsApp
                </a>
                <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1.5 break-all hover:text-burgundy-800">
                  <Mail width={14} height={14} /> {e.email}
                </a>
              </div>
              {e.message && <p className="mt-2 rounded-lg bg-sand/60 px-3 py-2 text-sm text-ink/80">“{e.message}”</p>}
            </div>
            <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
              <select
                value={e.status}
                onChange={(ev) => setStatus(e, ev.target.value as EnquiryStatus)}
                disabled={busyId === e.id}
                className="input py-2! text-sm"
                aria-label={`Status for ${e.name}`}
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="enrolled">Enrolled</option>
              </select>
              <button
                type="button"
                onClick={() => remove(e)}
                disabled={busyId === e.id}
                className="rounded-full border border-burgundy-200 px-4 py-2 text-xs font-medium text-burgundy-700 transition-colors hover:bg-burgundy-700 hover:text-ivory"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
