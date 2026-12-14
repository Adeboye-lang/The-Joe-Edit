import Image from "next/image";
import type { ReactNode } from "react";

/** Image banner used at the top of inner pages (matches the homepage hero). */
export function PageHero({
  eyebrow,
  title,
  intro,
  image,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  image: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate flex min-h-[18rem] items-center justify-center overflow-hidden bg-burgundy-950 sm:min-h-[22rem]">
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 animate-slow-zoom object-cover" />
      <div className="absolute inset-0 -z-10 bg-burgundy-950/60" />
      <div className="max-w-2xl animate-fade-up px-6 py-16 text-center">
        {eyebrow && <p className="eyebrow text-gold-300!">{eyebrow}</p>}
        <h1 className="mt-3 text-4xl text-ivory sm:text-5xl">{title}</h1>
        {intro && <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ivory/85">{intro}</p>}
        {children && <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </section>
  );
}
