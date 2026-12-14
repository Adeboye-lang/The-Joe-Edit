import Link from "next/link";

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="The Joe Edit home" className={`group inline-flex items-center gap-2.5 leading-none ${className}`}>
      <span
        aria-hidden
        className={`grid size-9 shrink-0 place-items-center rounded-full font-display text-[0.95rem] font-semibold ring-1 ${
          light ? "bg-ivory/10 text-gold-300 ring-gold-300/50" : "bg-white text-burgundy-800 ring-gold-400/70"
        }`}
      >
        JE
      </span>
      <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
        <span className={`font-display text-[1.25rem] font-medium transition-colors ${light ? "text-ivory" : "text-ink"}`}>The Joe</span>
        <span className={`font-script text-[1.65rem] ${light ? "text-gold-300" : "text-burgundy-700"}`}>Edit</span>
      </span>
    </Link>
  );
}
