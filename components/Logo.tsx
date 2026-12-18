import Link from "next/link";

function LogoMark({ light = false }: { light?: boolean }) {
  const stroke = light ? "#d9bf8a" : "#6e213b";
  const accent = light ? "#e9d8b4" : "#b48f52";
  const fill = light ? "rgba(255, 251, 250, 0.06)" : "#fffbfa";
  const textFill = light ? "#fffbfa" : "#431325";

  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden
      className="size-9 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:size-10"
    >
      {/* Outer luxury seal */}
      <circle cx="22" cy="22" r="20.25" fill={fill} stroke={stroke} strokeWidth="1.15" />
      <circle cx="22" cy="22" r="17.25" stroke={accent} strokeWidth="0.65" strokeOpacity="0.65" />

      {/* Subtle almond nail arch framing the monogram */}
      <path
        d="M14.5 29.5V19.5C14.5 13.8 18 9.75 22 9.75C26 9.75 29.5 13.8 29.5 19.5V29.5"
        stroke={accent}
        strokeWidth="0.85"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />

      {/* Four-point studio sparkle at the crown */}
      <path
        d="M22 5.2L22.65 7.1L24.55 7.75L22.65 8.4L22 10.3L21.35 8.4L19.45 7.75L21.35 7.1L22 5.2Z"
        fill={accent}
      />

      {/* Editorial JE monogram */}
      <text
        x="22"
        y="26.2"
        textAnchor="middle"
        fill={textFill}
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "13.5px",
          fontWeight: 600,
          letterSpacing: "0.06em",
        }}
      >
        JE
      </text>

      {/* Delicate bottom curve */}
      <path d="M16.5 31.2C18.2 32.4 20 33 22 33C24 33 25.8 32.4 27.5 31.2" stroke={accent} strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="The Joe Edit home" className={`group inline-flex items-center gap-2.5 leading-none sm:gap-3 ${className}`}>
      <LogoMark light={light} />
      <span className="inline-flex flex-col">
        <span className="inline-flex items-baseline gap-1 whitespace-nowrap sm:gap-1.5">
          <span
            className={`font-display text-[1.12rem] font-medium tracking-[0.01em] transition-colors sm:text-[1.28rem] ${
              light ? "text-ivory" : "text-ink"
            }`}
          >
            The Joe
          </span>
          <span className={`font-script text-[1.5rem] leading-none sm:text-[1.72rem] ${light ? "text-gold-300" : "text-burgundy-700"}`}>Edit</span>
        </span>
        <span
          className={`mt-0.5 text-[0.5rem] font-medium tracking-[0.22em] uppercase sm:text-[0.52rem] sm:tracking-[0.3em] ${
            light ? "text-gold-300/75" : "text-muted"
          }`}
        >
          Luxury Nail Studio
        </span>
      </span>
    </Link>
  );
}
