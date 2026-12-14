import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { ArrowRight, Calendar } from "@/components/icons";
import { ClassGrid } from "@/components/sections/Academy";
import { Faq, Founder, Gallery, Heading, SeeAll, Visit, Welcome } from "@/components/sections/Content";
import { ServicesGrid } from "@/components/sections/Services";
import { SectionHeading } from "@/components/SectionHeading";
import { bookHref, site } from "@/lib/site";

export default function Home() {
  return (
    <>
      {/* ——— Hero ——— */}
      <section className="relative isolate flex min-h-[30rem] items-center justify-center overflow-hidden bg-burgundy-950 sm:min-h-[36rem]">
        <Image src="/images/hero.jpg" alt="" fill priority sizes="100vw" className="-z-10 animate-slow-zoom object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-burgundy-950/70 via-burgundy-950/45 to-burgundy-950/80" />
        <div aria-hidden className="absolute -bottom-24 -left-24 -z-10 size-80 rounded-full bg-lilac-500/25 blur-3xl" />
        <div className="animate-fade-up px-6 py-24 text-center">
          <p className="flex items-center justify-center gap-3 text-[0.7rem] font-medium tracking-[0.35em] text-gold-300 uppercase">
            <span aria-hidden className="h-px w-8 bg-gold-300/70" />
            Luxury nail studio
            <span aria-hidden className="h-px w-8 bg-gold-300/70" />
          </p>
          <p className="mt-5 font-display text-6xl font-medium text-ivory sm:text-7xl lg:text-8xl">
            The Joe <span className="font-script text-[1.1em] font-normal text-gold-300">Edit</span>
          </p>
          <h1 className="mx-auto mt-5 max-w-xl font-sans text-base font-light tracking-wide text-ivory/90 sm:text-lg">
            Beautiful, long-lasting nails in {site.location.area}, {site.location.city} <span className="text-gold-300">•</span> Studio{" "}
            <span className="text-gold-300">•</span> Home service
          </h1>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href={bookHref} className={buttonClass("gold", "px-8!")}>
              Book now <ArrowRight width={16} height={16} />
            </Link>
            <Link href="/services" className={buttonClass("light", "px-8!")}>
              View prices
            </Link>
          </div>
        </div>
      </section>

      {/* ——— Highlights strip ——— */}
      <div className="border-b border-gold-400/30 bg-lilac-100">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-y-3 px-5 py-5 text-center text-sm text-burgundy-900 sm:px-6 lg:grid-cols-4">
          {["Studio & home service", "Sterilised tools, always", "Bespoke nail art", "Book online in minutes"].map((t) => (
            <li key={t} className="flex items-center justify-center gap-2">
              <span aria-hidden className="text-[0.6rem] text-gold-500">✦</span> {t}
            </li>
          ))}
        </ul>
      </div>

      {/* ——— Welcome ——— */}
      <section className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
        <Welcome />
      </section>

      {/* ——— Meet the founder ——— */}
      <section className="px-6 pt-4 pb-24 sm:pb-28">
        <Founder short />
      </section>

      {/* ——— Services & prices ——— */}
      <section className="px-5 pb-20 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-5xl">
          <SectionHeading align="center" title="Services & prices" />
          <div className="mt-10">
            <ServicesGrid limit={6} />
          </div>
          <SeeAll href="/services">See all services & prices</SeeAll>
        </div>
      </section>

      {/* ——— Gallery ——— */}
      <section className="bg-cream px-5 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            align="center"
            title="Fresh from the studio"
            intro="Recent sets from The Joe Edit. Have a look you love? Bring a photo and we'll make it yours."
          />
          <div className="mt-10">
            <Gallery limit={8} />
          </div>
          <SeeAll href="/gallery">View the gallery</SeeAll>
        </div>
      </section>

      {/* ——— Academy ——— */}
      <section className="bg-cream px-5 pb-20 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-6xl pt-4">
          <SectionHeading title="Join our academy" intro="Learn the craft with us. Pick a class date and book your seat online." />
          <div className="mt-10">
            <ClassGrid limit={3} />
          </div>
          <SeeAll href="/academy">See all classes & dates</SeeAll>
        </div>
      </section>

      {/* ——— Book ——— */}
      <section className="px-5 py-20 text-center sm:px-6 sm:py-24">
        <Heading icon={<Calendar width={26} height={26} className="text-burgundy-700" />}>Book an appointment</Heading>
        <p className="mx-auto mt-3 max-w-md text-muted">Choose a service and a time that suits you, and your appointment is reserved instantly.</p>
        <Link href={bookHref} className={buttonClass("primary", "mt-7 rounded-lg! px-8!")}>
          Book now <ArrowRight width={16} height={16} />
        </Link>
      </section>

      {/* ——— FAQ ——— */}
      <section className="border-t border-burgundy-900/8 px-5 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl">
          <SectionHeading align="center" title="Frequently asked questions" />
          <div className="mt-10">
            <Faq limit={4} />
          </div>
          <SeeAll href="/faq">All questions</SeeAll>
        </div>
      </section>

      {/* ——— Visit ——— */}
      <section className="bg-cream px-5 py-20 sm:px-6 sm:py-24">
        <Visit />
      </section>
    </>
  );
}
