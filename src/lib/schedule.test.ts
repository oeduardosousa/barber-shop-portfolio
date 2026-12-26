import { describe, expect, it } from "vitest";
import { covered, dayAppointments, openDays, slotsFor } from "./schedule";
import type { Booking } from "./store";

const durations = [45, 90, 30, 30, 70];
const barbers = [0, 1, 2, 3];
const days = () => openDays(8);

const marks = (day: Date, barber: number, bookings: Booking[] = []) =>
  dayAppointments(day, barber, bookings, durations).flatMap((a) => covered(a.time, durations[a.service]));

describe("schedule", () => {
  it("never puts two appointments on the same barber at the same time", () => {
    for (const day of days())
      for (const b of barbers) {
        const all = marks(day, b);
        expect(new Set(all).size).toBe(all.length);
      }
  });

  it("offers only slots where the whole service fits", () => {
    for (const day of days())
      for (const b of barbers) {
        const busy = new Set(marks(day, b));
        for (const s of slotsFor(day, b, 90, [], durations).filter((x) => x.free))
          expect(covered(s.label, 90).some((m) => busy.has(m))).toBe(false);
      }
  });

  it("blocks every slot that overlaps a new booking", () => {
    for (const day of days())
      for (const b of barbers) {
        const slot = slotsFor(day, b, 90, [], durations).find((s) => s.free);
        if (!slot) continue;
        const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
        const booking: Booking = { id: "1", code: "NB-1", service: 1, barber: b, day: key, time: slot.label, name: "Ana" };
        const taken = new Set(covered(slot.label, 90));
        for (const s of slotsFor(day, b, 30, [booking], durations).filter((x) => x.free))
          expect(covered(s.label, 30).some((m) => taken.has(m))).toBe(false);
      }
  });
});
