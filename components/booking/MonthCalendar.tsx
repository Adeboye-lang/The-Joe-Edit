"use client";

import { ChevronLeft, ChevronRight } from "@/components/icons";

export type DayVariant = "available" | "full" | "closed" | "unavailable" | "blocked" | "open";

export type DayInfo = {
  disabled: boolean;
  variant: DayVariant;
  /** Small dot under the number, e.g. "has bookings" in admin */
  dot?: boolean;
  label?: string;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

const variantClass: Record<DayVariant, string> = {
  available: "text-burgundy-900 hover:bg-burgundy-50 font-medium",
  open: "text-burgundy-900 hover:bg-burgundy-50",
  full: "text-muted/50 line-through decoration-burgundy-300",
  closed: "text-muted/40",
  unavailable: "text-muted/30",
  blocked: "bg-burgundy-100/60 text-burgundy-700 hover:bg-burgundy-100",
};

export function MonthCalendar({
  month,
  onMonthChange,
  selected,
  onSelect,
  dayInfo,
  today,
  canGoPrev = true,
  canGoNext = true,
  loading = false,
}: {
  month: string; // YYYY-MM
  onMonthChange: (month: string) => void;
  selected?: string | null;
  onSelect: (date: string) => void;
  dayInfo: (date: string) => DayInfo;
  today?: string;
  canGoPrev?: boolean;
  canGoNext?: boolean;
  loading?: boolean;
}) {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  // Monday-first offset
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onMonthChange(shiftMonth(month, -1))}
          disabled={!canGoPrev}
          className="grid size-10 place-items-center rounded-full text-burgundy-800 transition-colors hover:bg-burgundy-50 disabled:pointer-events-none disabled:opacity-25"
          aria-label="Previous month"
        >
          <ChevronLeft />
        </button>
        <p className="font-display text-2xl text-burgundy-900" aria-live="polite">
          {monthLabel(month)}
        </p>
        <button
          type="button"
          onClick={() => onMonthChange(shiftMonth(month, 1))}
          disabled={!canGoNext}
          className="grid size-10 place-items-center rounded-full text-burgundy-800 transition-colors hover:bg-burgundy-50 disabled:pointer-events-none disabled:opacity-25"
          aria-label="Next month"
        >
          <ChevronRight />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-7 text-center text-[0.65rem] font-medium tracking-[0.15em] text-muted uppercase">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-2">
            {d}
          </span>
        ))}
      </div>

      <div role="grid" className={`mt-1 grid grid-cols-7 gap-1 transition-opacity ${loading ? "opacity-40" : ""}`}>
        {cells.map((date, i) => {
          if (!date) return <span key={`e${i}`} />;
          const info = dayInfo(date);
          const isSelected = selected === date;
          const isToday = today === date;
          return (
            <button
              key={date}
              type="button"
              role="gridcell"
              disabled={info.disabled || loading}
              onClick={() => onSelect(date)}
              aria-selected={isSelected}
              aria-label={`${date}${info.label ? `, ${info.label}` : ""}`}
              className={`relative grid aspect-square place-items-center rounded-full text-sm transition-all duration-200 disabled:cursor-default sm:text-[0.95rem] ${
                isSelected ? "bg-burgundy-800! text-ivory! font-medium shadow-lg" : variantClass[info.variant]
              } ${isToday && !isSelected ? "ring-1 ring-gold-400" : ""}`}
            >
              {Number(date.slice(8))}
              {info.dot && (
                <span className={`absolute bottom-1.5 size-1 rounded-full ${isSelected ? "bg-gold-300" : "bg-gold-500"}`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
