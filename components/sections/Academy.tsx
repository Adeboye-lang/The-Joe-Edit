import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AcademyEnquiryForm } from "@/components/AcademyEnquiryForm";
import { ClassBookingForm } from "@/components/ClassBookingForm";
import { Calendar, MapPin } from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import { DEFAULT_CLASSES, sessionDates, type AcademyClass } from "@/lib/academy";
import { lagosNow } from "@/lib/booking/availability";
import { listClasses } from "@/lib/catalog";
import { formatDateShort, formatPrice, formatTime } from "@/lib/format";

async function loadClasses(): Promise<AcademyClass[]> {
  await connection(); // classes, dates and seats come live from the dashboard
  try {
    return await listClasses({ activeOnly: true, fromDate: lagosNow().date });
  } catch {
    return DEFAULT_CLASSES.map((c, i) => ({
      id: c.id,
      title: c.title,
      level: c.level,
      description: c.text,
      image: c.image,
      format: c.format,
      duration: c.duration,
      fee: c.fee,
      active: true,
      sortOrder: i,
      sessions: [],
    }));
  }
}

function ClassCard({ c }: { c: AcademyClass }) {
  const next = c.sessions.find((s) => s.seatsTaken < s.seats) ?? c.sessions[0];
  const full = !!next && next.seatsTaken >= next.seats;
  return (
    <article className="card card-hover flex h-full flex-col overflow-hidden">
      <div className="relative h-44 bg-lilac-100">
        <Image src={c.image} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs text-ink shadow-sm">
          <MapPin width={13} height={13} /> {c.format}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[1.25rem] leading-snug font-medium text-ink">{c.title}</h3>
        {(c.level || c.duration) && <p className="mt-1 text-sm text-muted">{[c.level, c.duration].filter(Boolean).join(" · ")}</p>}
        <p className="mt-3 flex items-start gap-2 text-sm text-muted">
          <Calendar width={15} height={15} className="mt-0.5 shrink-0" />
          {next ? (
            <span>
              {sessionDates(next, formatDateShort)} · {formatTime(next.startTime)}
              {c.sessions.length > 1 && <span className="text-burgundy-700"> · +{c.sessions.length - 1} more date{c.sessions.length > 2 ? "s" : ""}</span>}
              {full && <span className="ml-1 text-burgundy-700">(full)</span>}
            </span>
          ) : (
            "Dates coming soon"
          )}
        </p>
        <div className="mt-auto flex items-center justify-between pt-6">
          <span className="font-semibold text-burgundy-800">{c.fee === null ? "Fee on enquiry" : formatPrice(c.fee)}</span>
          <Link
            href={next ? `/academy?class=${c.id}#book-class` : `/academy?programme=${encodeURIComponent(c.title)}#enquire`}
            className="text-sm text-burgundy-800 hover:text-burgundy-600"
          >
            {next ? "Book a seat →" : "Enquire →"}
          </Link>
        </div>
      </div>
    </article>
  );
}

async function LiveClassGrid({ limit }: { limit?: number }) {
  const all = await loadClasses();
  const classes = limit ? all.slice(0, limit) : all;
  if (!classes.length) return <p className="text-muted">New classes are coming soon. Send us an enquiry to be the first to know.</p>;
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {classes.map((c, i) => (
        <Reveal key={c.id} delay={(i % 3) * 80} className="h-full">
          <ClassCard c={c} />
        </Reveal>
      ))}
    </div>
  );
}

/** Class cards with their next date, from the dashboard. */
export function ClassGrid({ limit }: { limit?: number }) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-[1.1rem] bg-lilac-100" />
          ))}
        </div>
      }
    >
      <LiveClassGrid limit={limit} />
    </Suspense>
  );
}

async function LiveClassBooking() {
  const classes = await loadClasses();
  return <ClassBookingForm classes={classes.filter((c) => c.sessions.length > 0)} />;
}

/** Seat booking form for upcoming class dates. */
export function ClassBooking() {
  return (
    <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-lilac-100" />}>
      <LiveClassBooking />
    </Suspense>
  );
}

async function LiveEnquiryForm() {
  const classes = await loadClasses();
  return <AcademyEnquiryForm classTitles={classes.map((c) => c.title)} />;
}

/** General academy enquiry (for classes without dates, or questions). */
export function ClassEnquiry() {
  return (
    <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-2xl bg-lilac-100" />}>
      <LiveEnquiryForm />
    </Suspense>
  );
}
