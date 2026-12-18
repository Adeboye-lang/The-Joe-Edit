"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { bookHref, navLinks } from "@/lib/site";
import { buttonClass } from "./Button";
import { ArrowRight, Close, Menu } from "./icons";
import { Logo } from "./Logo";

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation.
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpen(false);
  }

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 border-b border-gold-400/30 bg-burgundy-900/97 backdrop-blur-xl transition-shadow duration-300 ${
        scrolled ? "shadow-[0_8px_28px_-14px_rgba(42,10,22,0.7)]" : ""
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[4.5rem] lg:px-10">
        <Logo light className="relative z-10" />

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          <Link href="/" className={`text-sm transition-colors hover:text-gold-300 ${pathname === "/" ? "text-gold-300" : "text-ivory/85"}`}>
            Home
          </Link>
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm transition-colors hover:text-gold-300 ${pathname === l.href ? "text-gold-300" : "text-ivory/85"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href={bookHref} className={buttonClass("gold", "hidden px-4! py-2! min-[420px]:inline-flex sm:px-5! sm:py-2.5!")}>
            Book now
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="relative z-10 -mr-2 rounded-full p-2 text-ivory lg:hidden"
          >
            {open ? <Close width={26} height={26} /> : <Menu width={26} height={26} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        className={`fixed inset-x-0 top-16 bottom-0 overflow-y-auto bg-burgundy-900 transition-all duration-300 lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <nav aria-label="Mobile" className="flex flex-col px-6 pt-4 pb-10">
          {[{ href: "/", label: "Home" }, ...navLinks].map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              style={{ transitionDelay: open ? `${40 + i * 35}ms` : "0ms" }}
              className={`flex items-center justify-between border-b border-ivory/10 py-4 font-display text-2xl text-ivory transition-all duration-300 ${
                open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              }`}
            >
              {l.label}
              <ArrowRight width={18} height={18} className="text-gold-300" />
            </Link>
          ))}
          <Link href={bookHref} onClick={() => setOpen(false)} className={buttonClass("gold", "mt-8")}>
            Book an appointment
          </Link>
        </nav>
      </div>
    </header>
  );
}
