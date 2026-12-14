import { connection } from "next/server";
import { DEFAULT_SETTINGS } from "@/lib/booking/availability";
import { getSettings } from "@/lib/booking/store";
import type { DayHours } from "@/lib/booking/types";
import { formatTime } from "@/lib/format";

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

/** Groups consecutive days with identical hours: "Monday – Saturday: 9:00 AM – 7:00 PM". */
function group(hours: DayHours[], short: boolean) {
  const names = short ? SHORT : NAMES;
  const rows: { label: string; value: string }[] = [];
  let i = 0;
  while (i < ORDER.length) {
    const h = hours[ORDER[i]];
    let j = i;
    while (
      j + 1 < ORDER.length &&
      hours[ORDER[j + 1]].open === h.open &&
      (!h.open || (hours[ORDER[j + 1]].start === h.start && hours[ORDER[j + 1]].end === h.end))
    )
      j++;
    const label = i === j ? names[ORDER[i]] : `${names[ORDER[i]]} to ${names[ORDER[j]]}`;
    rows.push({ label, value: h.open ? `${formatTime(h.start)} to ${formatTime(h.end)}` : "Closed" });
    i = j + 1;
  }
  return rows;
}

async function loadHours() {
  await connection(); // read live from the database at request time
  try {
    return (await getSettings()).weeklyHours;
  } catch {
    return DEFAULT_SETTINGS.weeklyHours;
  }
}

/** Opening hours from the owner's dashboard settings. Wrap in <Suspense>. */
export async function OpeningHours({ variant = "table" }: { variant?: "table" | "compact" }) {
  const rows = group(await loadHours(), variant === "compact");
  if (variant === "compact") {
    return (
      <span className="block space-y-0.5">
        {rows.map((r) => (
          <span key={r.label} className="block">
            {r.label}: {r.value}
          </span>
        ))}
      </span>
    );
  }
  return (
    <dl className="space-y-2 text-sm text-ivory/70">
      {rows.map((r, i) => (
        <div key={r.label} className={`flex justify-between gap-6 ${i < rows.length - 1 ? "border-b border-ivory/10 pb-2" : ""}`}>
          <dt>{r.label}</dt>
          <dd className="text-right whitespace-nowrap">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Static fallback shown while live hours load (matches the default schedule). */
export function OpeningHoursFallback({ variant = "table" }: { variant?: "table" | "compact" }) {
  const rows = group(DEFAULT_SETTINGS.weeklyHours, variant === "compact");
  if (variant === "compact") return <span className="block">{rows.map((r) => `${r.label}: ${r.value}`).join(" · ")}</span>;
  return (
    <dl className="space-y-2 text-sm text-ivory/70">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-6">
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
