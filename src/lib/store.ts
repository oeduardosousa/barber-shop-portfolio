"use client";

import { useEffect, useSyncExternalStore } from "react";
import { hashPassword, newSalt } from "./password";

// Demo-only persistence: everything stays in this browser's localStorage.
export type Booking = { id: string; code: string; service: number; barber: number; day: string; time: string; name: string };
export type Account = { name: string; salt: string; hash: string; signedIn: boolean; password?: string };

const KEY = "nb-demo";
const EVT = "nb-store";
type Data = { account: Account | null; bookings: Booking[]; plan: number | null };
const EMPTY: Data = { account: null, bookings: [], plan: null };

let cache: Data = EMPTY;
let raw: string | null = null;

function read(): Data {
  try {
    const now = localStorage.getItem(KEY);
    if (now !== raw) {
      raw = now;
      cache = now ? { ...EMPTY, ...JSON.parse(now) } : EMPTY;
    }
  } catch {
    /* storage blocked: behave as empty */
  }
  return cache;
}

function write(next: Data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    cache = next;
  }
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Accounts saved by earlier versions kept the password as typed; replace it with a hash. */
async function upgradeAccount() {
  const password = read().account?.password;
  if (password === undefined) return;
  const salt = newSalt();
  const hash = await hashPassword(password, salt);
  const account = read().account;
  if (account?.password !== password) return;
  write({ ...read(), account: { name: account.name, signedIn: account.signedIn, salt, hash } });
}

export function useDemoData(): Data {
  useEffect(() => void upgradeAccount(), []);
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const store = {
  async createAccount(name: string, password: string) {
    const salt = newSalt();
    const hash = await hashPassword(password, salt);
    write({ ...read(), account: { name, salt, hash, signedIn: true } });
  },
  async signIn(name: string, password: string) {
    await upgradeAccount();
    const a = read().account;
    if (!a || a.name.toLowerCase() !== name.trim().toLowerCase() || a.hash !== (await hashPassword(password, a.salt))) return false;
    write({ ...read(), account: { ...a, signedIn: true } });
    return true;
  },
  signOut() {
    const a = read().account;
    if (a) write({ ...read(), account: { ...a, signedIn: false } });
  },
  /** Index of the monthly plan the demo client paid for in checkout. */
  setPlan(plan: number) {
    write({ ...read(), plan });
  },
  addBooking(b: Omit<Booking, "id" | "code">) {
    const id = `${Date.now()}`;
    const booking: Booking = { ...b, id, code: `NB-${Math.floor(1000 + Math.random() * 9000)}` };
    write({ ...read(), bookings: [...read().bookings, booking] });
    return booking;
  },
  cancel(id: string) {
    write({ ...read(), bookings: read().bookings.filter((b) => b.id !== id) });
  },
};
