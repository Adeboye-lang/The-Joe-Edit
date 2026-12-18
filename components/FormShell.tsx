import type { ReactNode } from "react";
import { site, whatsappLink } from "@/lib/site";
import { Phone, WhatsApp } from "./icons";

/**
 * Card layout shared by the site's forms: the form in a white card with a gold edge,
 * and a burgundy side panel explaining what happens next.
 */
export function FormShell({ children, title, steps, note }: { children: ReactNode; title: string; steps: string[]; note?: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_19rem] lg:items-start">
      <div className="relative overflow-hidden rounded-[1.5rem] bg-white p-5 shadow-[0_30px_70px_-40px_rgba(67,19,37,0.45)] ring-1 ring-burgundy-900/8 sm:p-9">
        <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-300 via-gold-500 to-lilac-300" />
        {children}
      </div>
      <aside className="relative overflow-hidden rounded-[1.5rem] bg-burgundy-900 p-7 text-ivory lg:sticky lg:top-24">
        <div aria-hidden className="absolute -top-16 -right-16 size-48 rounded-full bg-lilac-500/25 blur-2xl" />
        <p className="text-[0.68rem] font-medium tracking-[0.3em] text-gold-300 uppercase">{title}</p>
        <ol className="mt-5 space-y-4">
          {steps.map((s, i) => (
            <li key={s} className="flex gap-3 text-sm leading-relaxed text-ivory/85">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-gold-400/60 font-display text-base text-gold-300">{i + 1}</span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
        {note && <p className="mt-6 border-t border-ivory/10 pt-5 text-xs leading-relaxed text-ivory/65">{note}</p>}
        <div className="mt-6 space-y-2.5 border-t border-ivory/10 pt-5 text-sm">
          <a href={whatsappLink("Hello The Joe Edit! I have a question.")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 text-ivory/85 hover:text-gold-300">
            <WhatsApp width={17} height={17} className="text-gold-300" /> Chat on WhatsApp
          </a>
          <a href={`tel:${site.phone.tel}`} className="flex items-center gap-2.5 text-ivory/85 hover:text-gold-300">
            <Phone width={17} height={17} className="text-gold-300" /> {site.phone.display}
          </a>
        </div>
      </aside>
    </div>
  );
}

/** Numbered heading inside a form, e.g. "1 Choose your service". */
export function FormStep({ n, children }: { n: number; children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 border-b border-burgundy-900/8 pb-3 font-display text-[1.2rem] font-medium text-ink">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-burgundy-800 font-sans text-sm font-medium text-gold-300">{n}</span>
      {children}
    </p>
  );
}
