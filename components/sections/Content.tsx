import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass, ExternalButton, LinkButton } from "@/components/Button";
import { ArrowRight, Calendar, Check, Clock, Instagram, Mail, MapPin, Phone, WhatsApp } from "@/components/icons";
import { OpeningHours, OpeningHoursFallback } from "@/components/OpeningHours";
import { Reveal } from "@/components/Reveal";
import { faqs } from "@/lib/faq";
import { bookHref, founder, mapsDirectionsUrl, mapsEmbedUrl, site, whatsappLink } from "@/lib/site";

/** Section heading with an optional icon, centred like the reference design. */
export function Heading({ icon, children, as: Tag = "h2" }: { icon?: React.ReactNode; children: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <Tag className="flex items-center justify-center gap-2.5 text-center text-3xl text-ink sm:text-[2.4rem]">
      {icon}
      {children}
    </Tag>
  );
}

export function SeeAll({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="mt-8 text-center">
      <Link href={href} className={buttonClass("outline", "rounded-lg!")}>
        {children} <ArrowRight width={16} height={16} />
      </Link>
    </div>
  );
}

export function Welcome() {
  return (
    <Reveal>
      <h2 className="text-3xl text-ink sm:text-[2.3rem]">Welcome to The Joe Edit</h2>
      <div className="mt-6 space-y-5 leading-relaxed text-muted">
        <p>Welcome to The Joe Edit, where luxury is made personal.</p>
        <p>
          Whether you want a bold, beautifully crafted set or a soft reset for your natural nails, you&apos;re in the right hands. Visit
          our studio or book a home service, and expect the same calm, unhurried care every time.
        </p>
        <p>Our vision is simple: nails that are stunning, comfortable and long-lasting, in a space that feels like home.</p>
        <p>Your safety comes first. Every appointment uses clean, sterilized tools and carefully chosen, quality products.</p>
        <p>At The Joe Edit, you&apos;re never just a booking. Come as you are, have a great experience, leave glowing.</p>
      </div>
    </Reveal>
  );
}

export function Founder({ short = false }: { short?: boolean }) {
  const story = short ? founder.story.slice(0, 2) : founder.story;
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-12 overflow-x-clip py-4 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20 lg:overflow-visible">
      {/* Large arch portrait */}
      <Reveal className="relative mx-auto w-[calc(100%-2rem)] max-w-[26rem] lg:w-full lg:max-w-none">
        <div aria-hidden className="absolute -inset-3 translate-x-4 translate-y-4 rounded-t-full rounded-b-[2rem] border border-gold-400/70 sm:-inset-4" />
        <div aria-hidden className="absolute -top-6 -left-6 size-32 rounded-full bg-lilac-200/70 blur-2xl" />
        <div className="relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-[2rem] bg-lilac-100 shadow-[0_40px_70px_-35px_rgba(67,19,37,0.6)]">
          <Image
            src={founder.photo}
            alt={founder.name ? `${founder.name}, founder of The Joe Edit` : "The Joe Edit founder"}
            fill
            sizes="(min-width: 1024px) 40vw, 26rem"
            className="object-cover"
          />
        </div>
        <div className="absolute -bottom-6 left-1/2 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 rounded-full bg-burgundy-900 px-4 py-2.5 text-center shadow-xl ring-1 ring-gold-400/50 sm:px-6 sm:py-3">
          <p className="font-script text-2xl leading-none text-gold-300 sm:text-3xl">{founder.name || "The Joe Edit"}</p>
          <p className="mt-1 text-[0.58rem] leading-snug tracking-[0.2em] text-ivory/80 uppercase sm:text-[0.62rem] sm:tracking-[0.25em]">{founder.role}</p>
        </div>
      </Reveal>

      <Reveal delay={120} className="text-center lg:text-left">
        <p className="eyebrow">Meet the founder</p>
        <h2 className="mt-3 text-4xl text-ink sm:text-5xl lg:text-[3rem]">
          {founder.name ? (
            founder.name
          ) : (
            <>
              The heart of <em className="text-burgundy-700">The Joe Edit</em>
            </>
          )}
        </h2>
        <span aria-hidden className="mx-auto mt-5 block h-px w-16 bg-gradient-to-r from-gold-400 to-transparent lg:mx-0" />
        <blockquote className="relative mt-7 font-display text-xl leading-snug text-burgundy-800 italic sm:text-[1.6rem]">
          <span aria-hidden className="absolute -top-6 -left-1 hidden font-display text-7xl leading-none text-gold-400/60 not-italic lg:block">
            &ldquo;
          </span>
          {founder.quote}
        </blockquote>
        <div className="mt-6 space-y-4 leading-relaxed text-muted">
          {story.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <ul className="mt-8 flex flex-wrap justify-center gap-2.5 lg:justify-start">
          {founder.highlights.map((h) => (
            <li key={h} className="chip">
              <Check width={15} height={15} className="text-burgundy-700" /> {h}
            </li>
          ))}
        </ul>
        <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
          <LinkButton href={bookHref}>
            {founder.name ? `Book with ${founder.name}` : "Book your appointment"} <ArrowRight width={16} height={16} />
          </LinkButton>
          {short && (
            <LinkButton href="/about" variant="outline">
              Read our story
            </LinkButton>
          )}
        </div>
      </Reveal>
    </div>
  );
}

const galleryImages = [
  { src: "/images/IMG_0655.jpg", tall: true, position: "object-center", alt: "Mixed stiletto French nail set with tortoiseshell, burgundy stripes, and 3D white accents" },
  { src: "/images/IMG_3399.jpg", tall: false, position: "object-[50%_72%]", alt: "Square French nail set with deep burgundy tips and silver chrome outline" },
  { src: "/images/IMG_2638.jpg", tall: false, position: "object-[50%_68%]", alt: "Square multicolor French nail set with silver chrome glitter accent" },
  { src: "/images/IMG_2800.jpg", tall: true, position: "object-center", alt: "Red glitter stiletto nails paired with henna hand art" },
  { src: "/images/IMG_0741.jpg", tall: true, position: "object-center", alt: "Pink and lilac almond nail art with starburst and swirl details" },
  { src: "/images/IMG_1403.jpg", tall: false, position: "object-[50%_45%]", alt: "Milky pink stiletto nail set" },
  { src: "/images/IMG_3099.jpg", tall: false, position: "object-[50%_55%]", alt: "Short oval French nail set with varied animal-print and neon tips" },
  { src: "/images/IMG_4155.jpg", tall: true, position: "object-center", alt: "Silver shimmer almond nails with gold, pink, and green tulip art" },
  { src: "/images/IMG_0985.jpg", tall: true, position: "object-center", alt: "Champagne cat-eye shimmer square nails with 3D swirl" },
  { src: "/images/IMG_1407.jpg", tall: false, position: "object-[50%_55%]", alt: "Burgundy chrome and pearl-glitter stiletto nail set" },
  { src: "/images/IMG_4653.jpg", tall: false, position: "object-[50%_58%]", alt: "Almond nude nails with gold glitter French tips" },
  { src: "/images/IMG_3395.jpg", tall: true, position: "object-center", alt: "Close-up of burgundy and silver chrome French thumb nails" },
  { src: "/images/IMG_2348.jpg", tall: false, position: "object-[50%_55%]", alt: "Berry-red shimmer almond nail set" },
  { src: "/images/IMG_4864.jpg", tall: false, position: "object-[50%_80%]", alt: "Short square French nail set with red and white polka-dot tips" },
];

/** Photo grid. To change photos, edit the list above (files live in public/images). */
export function Gallery({ limit }: { limit?: number }) {
  const images = limit ? galleryImages.slice(0, limit) : galleryImages;
  return (
    <>
      <div className="columns-2 gap-3 sm:gap-4 lg:columns-4">
        {images.map((g, i) => (
          <Reveal key={g.src} delay={(i % 4) * 70} className="mb-3 break-inside-avoid sm:mb-4">
            <a
              href={site.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="See more on Instagram"
              className={`group relative block overflow-hidden rounded-xl ${g.tall ? "aspect-[3/4]" : "aspect-square"}`}
            >
              <Image src={g.src} alt={g.alt} fill sizes="(min-width: 1024px) 25vw, 50vw" className={`object-cover ${g.position} transition-transform duration-700 group-hover:scale-105`} />
            </a>
          </Reveal>
        ))}
      </div>
      {!limit && (
        <div className="mt-8 text-center">
          <ExternalButton href={site.instagram.url} variant="outline" className="rounded-lg!">
            <Instagram width={16} height={16} /> More on {site.instagram.handle}
          </ExternalButton>
        </div>
      )}
    </>
  );
}

export function Faq({ limit }: { limit?: number }) {
  const list = limit ? faqs.slice(0, limit) : faqs;
  return (
    <div className="space-y-3">
      {list.map((f) => (
        <details key={f.q} className="group card px-5 open:shadow-[0_14px_30px_-22px_rgba(67,19,37,0.4)]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-ink [&::-webkit-details-marker]:hidden">
            {f.q}
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-lilac-100 text-burgundy-800 transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-5 leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** "Visit the studio": phone, address, live opening hours, buttons and map. */
export function Visit({ headingAs = "h2", withEmail = false }: { headingAs?: "h1" | "h2"; withEmail?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <Heading as={headingAs} icon={<MapPin width={26} height={26} className="text-burgundy-700" />}>
        Visit the studio
      </Heading>
      <ul className="mt-7 space-y-3 text-muted">
        <li>
          <a href={`tel:${site.phone.tel}`} className="inline-flex items-center gap-2 hover:text-burgundy-700">
            <Phone width={17} height={17} /> {site.phone.display}
          </a>
        </li>
        {withEmail && (
          <li>
            <a href={`mailto:${site.email}`} className="inline-flex items-center gap-2 break-all hover:text-burgundy-700">
              <Mail width={17} height={17} /> {site.email}
            </a>
          </li>
        )}
        <li className="inline-flex items-center gap-2">
          <MapPin width={17} height={17} /> {site.location.addressLine}
        </li>
        <li className="flex items-start justify-center gap-2">
          <Clock width={17} height={17} className="mt-0.5 shrink-0" />
          <Suspense fallback={<OpeningHoursFallback variant="compact" />}>
            <OpeningHours variant="compact" />
          </Suspense>
        </li>
      </ul>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href={bookHref} className={buttonClass("primary", "rounded-lg!")}>
          <Calendar width={16} height={16} /> Book now
        </Link>
        <a href={whatsappLink("Hello The Joe Edit! I have a question.")} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "rounded-lg!")}>
          <WhatsApp width={16} height={16} /> Ask a question
        </a>
      </div>
      <div className="card relative mt-10 h-72 overflow-hidden sm:h-80">
        {/* Update site.location.mapQuery in lib/site.ts with the exact studio pin */}
        <iframe
          title={`Map of ${site.location.addressLine}`}
          src={mapsEmbedUrl()}
          className="absolute inset-0 size-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <a href={mapsDirectionsUrl()} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm text-burgundy-800 hover:text-burgundy-600">
        Get directions <ArrowRight width={15} height={15} />
      </a>
    </div>
  );
}
