import Link from "next/link";
import { Suspense } from "react";
import { bookHref, footerLinks, site, whatsappLink } from "@/lib/site";
import { buttonClass } from "./Button";
import { Instagram, Mail, Phone, WhatsApp } from "./icons";
import { Logo } from "./Logo";
import { OpeningHours, OpeningHoursFallback } from "./OpeningHours";

export function Footer() {
  return (
    <footer className="border-t-2 border-gold-400/60 bg-burgundy-950 text-sm text-ivory/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:px-10">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs leading-relaxed">
            A luxury nail studio in {site.location.area}, {site.location.city}, creating beautiful, comfortable and long-lasting nails in the
            studio or at home.
          </p>
          <Link href={bookHref} className={buttonClass("gold", "mt-6 px-5! py-2.5!")}>
            Book an appointment
          </Link>
        </div>

        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-gold-300 uppercase">Visit</p>
          <p className="mt-4 leading-relaxed">{site.location.addressLine}, Nigeria.</p>
          <div className="mt-3 leading-relaxed">
            <Suspense fallback={<OpeningHoursFallback variant="compact" />}>
              <OpeningHours variant="compact" />
            </Suspense>
          </div>
        </div>

        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-gold-300 uppercase">Explore</p>
          <ul className="mt-4 space-y-2.5">
            {footerLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors hover:text-lilac-200">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] text-gold-300 uppercase">Contact</p>
          <ul className="mt-4 space-y-3">
            <li>
              <a href={`tel:${site.phone.tel}`} className="flex items-center gap-2.5 transition-colors hover:text-lilac-200">
                <Phone width={17} height={17} className="shrink-0 text-gold-300" /> {site.phone.display}
              </a>
            </li>
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 transition-colors hover:text-lilac-200">
                <WhatsApp width={17} height={17} className="shrink-0 text-gold-300" /> WhatsApp
              </a>
            </li>
            <li>
              <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 transition-colors hover:text-lilac-200">
                <Instagram width={17} height={17} className="shrink-0 text-gold-300" /> {site.instagram.handle}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="flex items-center gap-2.5 break-all transition-colors hover:text-lilac-200">
                <Mail width={17} height={17} className="shrink-0 text-gold-300" /> {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5 pb-24 text-xs sm:flex-row sm:justify-between sm:px-6 sm:pb-5 lg:px-10">
          <p>© {site.name}. All rights reserved.</p>
          <p>3rd Avenue · Gwarinpa · Abuja</p>
        </div>
      </div>
    </footer>
  );
}
