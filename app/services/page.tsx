import type { Metadata } from "next";
import { LinkButton } from "@/components/Button";
import { PageHero } from "@/components/PageHero";
import { ServicesGrid } from "@/components/sections/Services";
import { bookHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Services & Prices",
  description: "Gel manicures, extensions, bespoke nail art, pedicures and home appointments in Gwarinpa, Abuja, with prices.",
};

const notes = [
  "Prices are a guide. Final pricing for bespoke art depends on design and length.",
  "Please arrive with bare nails, or book a removal if you're wearing gel or extensions.",
  "Home service covers travel within Abuja. Locations further out may attract a small surcharge.",
  "Need to reschedule? Message us on WhatsApp at least 24 hours before your appointment.",
];

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services & Prices"
        title="Our menu"
        intro="Every service includes careful prep, shaping and cuticle care. Tap any service to book it."
        image="/images/service-luxury.jpg"
      >
        <LinkButton href={bookHref} className="rounded-lg!">
          Book an appointment
        </LinkButton>
      </PageHero>
      <section className="px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-5xl">
          <ServicesGrid />
          <div className="card mt-12 p-6 sm:p-8">
            <p className="font-display text-xl text-ink">Good to know</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {notes.map((n) => (
                <li key={n} className="flex gap-3 text-sm leading-relaxed text-muted">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold-400" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
