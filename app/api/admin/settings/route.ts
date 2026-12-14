import { isAdmin, requireAdminMutation, unauthorized } from "@/lib/auth";
import { isValidDate, TIME_RE, toMinutes } from "@/lib/booking/availability";
import { getSettings, saveSettings } from "@/lib/booking/store";
import type { AvailabilitySettings } from "@/lib/booking/types";

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return Response.json({ settings: await getSettings() }, { headers: { "Cache-Control": "no-store" } });
}

function int(v: unknown, min: number, max: number) {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function validate(raw: Record<string, unknown>): { settings?: AvailabilitySettings; error?: string } {
  const hours = raw.weeklyHours;
  if (!Array.isArray(hours) || hours.length !== 7) return { error: "Weekly hours must list all 7 days." };
  const weeklyHours = [];
  for (const h of hours) {
    const open = Boolean(h?.open);
    const start = String(h?.start ?? "");
    const end = String(h?.end ?? "");
    if (!TIME_RE.test(start) || !TIME_RE.test(end)) return { error: "Opening times must be in HH:MM format." };
    if (open && toMinutes(end) <= toMinutes(start)) return { error: "Closing time must be after opening time." };
    weeklyHours.push({ open, start, end });
  }
  const slotInterval = int(raw.slotInterval, 15, 240);
  const bufferMinutes = int(raw.bufferMinutes, 0, 120);
  const leadTimeMinutes = int(raw.leadTimeMinutes, 0, 72 * 60);
  const maxAdvanceDays = int(raw.maxAdvanceDays, 1, 365);
  if (slotInterval === null || bufferMinutes === null || leadTimeMinutes === null || maxAdvanceDays === null) {
    return { error: "Please check the booking rules. One of the numbers is out of range." };
  }
  const blockedDates = Array.isArray(raw.blockedDates) ? raw.blockedDates.map(String) : [];
  if (!blockedDates.every(isValidDate)) return { error: "Invalid blocked date." };
  const blockedSlots = Array.isArray(raw.blockedSlots) ? raw.blockedSlots : [];
  const cleanSlots = [];
  for (const s of blockedSlots) {
    const date = String(s?.date ?? "");
    const time = String(s?.time ?? "");
    if (!isValidDate(date) || !TIME_RE.test(time)) return { error: "Invalid blocked time slot." };
    cleanSlots.push({ date, time });
  }
  const rawOverrides = Array.isArray(raw.dateOverrides) ? raw.dateOverrides : [];
  const overrideMap = new Map<string, { date: string; open: boolean; start: string; end: string }>();
  for (const o of rawOverrides) {
    const date = String(o?.date ?? "");
    const open = Boolean(o?.open);
    const start = String(o?.start ?? "");
    const end = String(o?.end ?? "");
    if (!isValidDate(date) || !TIME_RE.test(start) || !TIME_RE.test(end)) return { error: "Invalid custom date hours." };
    if (open && toMinutes(end) <= toMinutes(start)) return { error: "Custom closing time must be after opening time." };
    overrideMap.set(date, { date, open, start, end });
  }
  const dateOverrides = [...overrideMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  return {
    settings: {
      weeklyHours,
      slotInterval,
      bufferMinutes,
      leadTimeMinutes,
      maxAdvanceDays,
      blockedDates: [...new Set(blockedDates)].sort(),
      blockedSlots: cleanSlots,
      dateOverrides,
    },
  };
}

export async function PUT(request: Request) {
  const denied = await requireAdminMutation(request);
  if (denied) return denied;
  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const { settings, error } = validate(raw);
  if (!settings) return Response.json({ error }, { status: 422 });
  return Response.json({ settings: await saveSettings(settings) });
}
