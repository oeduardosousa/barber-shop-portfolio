import type { Booking } from "./store";

export const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const toLabel = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

/** Sunday and Monday are closed; Saturday closes at 17:00. */
export const closeHour = (d: Date) => (d.getDay() === 6 ? 17 : d.getDay() >= 2 && d.getDay() <= 5 ? 19 : 0);

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Deterministic fake "already booked" so a day looks lived-in but never changes between renders. */
export const taken = (day: string, barber: number, slot: string) => hash(`${day}|${barber}|${slot}`) % 100 < 32;

export function openDays(count: number) {
  const out: Date[] = [];
  const now = new Date();
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  for (let i = 0; out.length < count && i < 30; i++) {
    // Skip today once the shop is (nearly) closed.
    const lateToday = i === 0 && now.getHours() * 60 + now.getMinutes() > closeHour(d) * 60 - 90;
    if (closeHour(d) > 0 && !lateToday) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/** Half-hour marks covered by an appointment that starts at `time` and lasts `minutes`. */
export function covered(time: string, minutes: number) {
  const out: number[] = [];
  for (let m = toMin(time); m < toMin(time) + minutes; m += 30) out.push(m);
  return out;
}

export function slotsFor(day: Date, barber: number, minutes: number, bookings: Booking[], durations: number[]) {
  const key = dayKey(day);
  const close = closeHour(day) * 60;
  const now = new Date();
  const nowMin = dayKey(now) === key ? now.getHours() * 60 + now.getMinutes() : -1;
  // Same list the barber sees, so a slot is free only if the whole service fits.
  const busy = new Set(dayAppointments(day, barber, bookings, durations).flatMap((a) => covered(a.time, durations[a.service])));
  const out: { label: string; free: boolean }[] = [];
  for (let m = 9 * 60; m + minutes <= close; m += 30) {
    const label = toLabel(m);
    out.push({ label, free: m > nowMin && !covered(label, minutes).some((x) => busy.has(x)) });
  }
  return out;
}

/** Simulated walk-in clients: roughly half have a plan (index into the plans list), the rest none. */
export const simPlan = (client: string, planCount: number): number | null => {
  const h = hash(`${client}|plan`);
  return h % 100 < 55 ? (h >>> 8) % planCount : null;
};

const CLIENTS = ["Lucas M.", "Pedro A.", "Marcos V.", "Diego R.", "Felipe S.", "André L.", "Gustavo P.", "Caio T.", "Henrique B.", "Vitor C."];

export type Appt = { time: string; client: string; service: number; real: boolean; id?: string };

/** The barber's day: anything booked through the client side, plus simulated walk-ins that never overlap. */
export function dayAppointments(day: Date, barber: number, bookings: Booking[], durations: number[]): Appt[] {
  const key = dayKey(day);
  const close = closeHour(day) * 60;
  const real = bookings.filter((b) => b.day === key && b.barber === barber);
  const out: Appt[] = real.map((b) => ({ time: b.time, client: b.name, service: b.service, real: true, id: b.id }));
  const booked = new Set(real.flatMap((b) => covered(b.time, durations[b.service])));
  // Walk-ins are laid out ignoring real bookings first, so booking one never moves the others.
  let nextFree = 9 * 60;
  for (let m = 9 * 60; m < close; m += 30) {
    const label = toLabel(m);
    if (m < nextFree || !taken(key, barber, label)) continue;
    const h = hash(`${key}|${barber}|${label}|who`);
    const service = (h >>> 8) % durations.length;
    if (m + durations[service] > close) continue;
    nextFree = m + durations[service];
    if (covered(label, durations[service]).some((x) => booked.has(x))) continue;
    out.push({ time: label, client: CLIENTS[h % CLIENTS.length], service, real: false });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
