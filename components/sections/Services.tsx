import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { HomeIcon } from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import { listServices } from "@/lib/catalog";
import { formatDuration, formatPrice } from "@/lib/format";
import { DEFAULT_SERVICES, type Service } from "@/lib/services";
import { bookServiceHref } from "@/lib/site";

async function LiveServices({ limit }: { limit?: number }) {
  await connection(); // names and prices come live from the dashboard
  let all: Service[];
  try {
    all = await listServices({ activeOnly: true });
  } catch {
    all = DEFAULT_SERVICES;
  }
  const services = limit ? all.slice(0, limit) : all;
  if (!services.length) return <p className="text-center text-muted">Our service menu is being updated. Please check back soon.</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s, i) => (
        <Reveal key={s.id} delay={(i % 3) * 70} className="h-full">
          <ServiceTile service={s} />
        </Reveal>
      ))}
    </div>
  );
}

/** Service cards from the dashboard. Pass `limit` for a homepage preview. */
export function ServicesGrid({ limit }: { limit?: number }) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: limit ?? 6 }, (_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-[1.1rem] bg-lilac-100" />
          ))}
        </div>
      }
    >
      <LiveServices limit={limit} />
    </Suspense>
  );
}

function ServiceTile({ service }: { service: Service }) {
  return (
    <Link href={bookServiceHref(service.id)} className="card card-hover group flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-[1.2rem] leading-snug font-medium text-ink">{service.name}</h3>
        {service.location === "home" && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-lilac-100 px-2 py-0.5 text-[0.7rem] text-burgundy-900">
            <HomeIcon width={12} height={12} /> Home
          </span>
        )}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{service.description}</p>
      <div className="mt-auto flex items-center justify-between pt-5 text-sm">
        <span className="font-semibold text-burgundy-800">{formatPrice(service.price, service.priceFrom)}</span>
        <span className="inline-flex items-center gap-3 text-xs text-muted">
          {formatDuration(service.durationMinutes)}
          <span className="font-semibold text-burgundy-800 opacity-0 transition-opacity group-hover:opacity-100">Book →</span>
        </span>
      </div>
    </Link>
  );
}
