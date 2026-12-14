import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  light = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  align?: "left" | "center";
  light?: boolean;
}) {
  const center = align === "center";
  return (
    <Reveal className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className={`eyebrow ${light ? "text-gold-300!" : ""}`}>{eyebrow}</p>}
      <h2 className={`${eyebrow ? "mt-3" : ""} text-3xl sm:text-4xl lg:text-[2.8rem] ${light ? "text-ivory" : "text-ink"}`}>{title}</h2>
      {center && !light && (
        <span aria-hidden className="mx-auto mt-4 flex items-center justify-center gap-2 text-gold-400">
          <span className="h-px w-10 bg-gradient-to-l from-gold-400 to-transparent" />
          <span className="text-[0.55rem]">✦</span>
          <span className="h-px w-10 bg-gradient-to-r from-gold-400 to-transparent" />
        </span>
      )}
      {intro && (
        <p className={`mt-4 text-base leading-relaxed ${light ? "text-ivory/75" : "text-muted"}`}>{intro}</p>
      )}
    </Reveal>
  );
}
