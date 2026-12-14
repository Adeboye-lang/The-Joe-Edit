"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { bookHref, whatsappLink } from "@/lib/site";
import { Calendar, WhatsApp } from "./icons";

/** Floating "Book now" pill plus a small WhatsApp button, bottom-right on every public page. */
export function FloatingActions() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/book")) return null;
  return (
    <div className="fixed right-4 bottom-4 z-40 flex items-center gap-2.5 sm:right-6 sm:bottom-6">
      <a
        href={whatsappLink("Hello The Joe Edit! I'd like to make an enquiry.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="grid size-12 place-items-center rounded-full bg-white text-burgundy-800 shadow-[0_10px_28px_-10px_rgba(42,10,22,0.45)] ring-1 ring-burgundy-900/10 transition-transform duration-300 hover:scale-105"
      >
        <WhatsApp width={22} height={22} />
      </a>
      <Link
        href={bookHref}
        className="inline-flex items-center gap-2 rounded-full bg-burgundy-800 px-5 py-3.5 text-sm font-semibold text-ivory shadow-[0_12px_30px_-10px_rgba(42,10,22,0.6)] transition-all duration-300 hover:bg-burgundy-900"
      >
        <Calendar width={18} height={18} /> Book now
      </Link>
    </div>
  );
}
