import type { Metadata } from "next";
import { Instagram, Mail, Phone, WhatsApp } from "@/components/icons";
import { Visit } from "@/components/sections/Content";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Visit The Joe Edit on 3rd Avenue, Gwarinpa, Abuja, or reach us on WhatsApp, phone, email and Instagram.",
};

const ways = [
  { icon: <WhatsApp width={22} height={22} />, label: "WhatsApp", value: "Chat with us", href: whatsappLink("Hello The Joe Edit!"), external: true },
  { icon: <Phone width={22} height={22} />, label: "Call", value: site.phone.display, href: `tel:${site.phone.tel}` },
  { icon: <Instagram width={22} height={22} />, label: "Instagram", value: site.instagram.handle, href: site.instagram.url, external: true },
  { icon: <Mail width={22} height={22} />, label: "Email", value: site.email, href: `mailto:${site.email}` },
];

export default function ContactPage() {
  return (
    <>
      <section className="bg-cream px-5 py-16 sm:px-6 sm:py-20">
        <Visit headingAs="h1" withEmail />
      </section>
      <section className="px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ways.map((w) => (
            <a
              key={w.label}
              href={w.href}
              {...(w.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="card card-hover flex flex-col items-center p-6 text-center"
            >
              <span className="grid size-12 place-items-center rounded-full bg-lilac-100 text-burgundy-800">{w.icon}</span>
              <span className="mt-4 text-xs font-semibold tracking-[0.2em] text-muted uppercase">{w.label}</span>
              <span className="mt-1 text-sm text-ink [overflow-wrap:anywhere]">{w.value}</span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
