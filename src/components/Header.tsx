"use client";

import { Menu, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { SHOP_NAME } from "@/lib/brand";
import { AccountButton, BookButton, MineButton } from "./booking";
import { ViewSwitch } from "./role-gate";

const LINKS = ["services", "team", "gallery", "plans", "contact"] as const;

/** Rolls the page to a section with an eased glide instead of the browser's instant jump. */
export function rollTo(e: React.MouseEvent<HTMLAnchorElement>, id: string, onDone?: () => void) {
  const target = document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  history.replaceState(null, "", `#${id}`);
  const go = () => {
    const header = document.querySelector("header");
    const offset = (header?.getBoundingClientRect().height ?? 0) + 8;
    const from = window.scrollY;
    const to = id === "top" ? 0 : Math.max(0, target.getBoundingClientRect().top + from - offset);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0 : Math.min(1100, 450 + Math.abs(to - from) * 0.25);
    if (duration === 0) {
      window.scrollTo(0, to);
      return;
    }
    const start = performance.now();
    const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      window.scrollTo(0, from + (to - from) * ease(p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (onDone) {
    // The mobile menu locks body scroll while open; let it unlock before rolling.
    onDone();
    setTimeout(go, 80);
  } else {
    go();
  }
}

export function LangSwitch() {
  const t = useTranslations("lang");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t("label")} className="lang">
      <span
        aria-hidden
        className="lang-thumb"
        style={{ transform: locale === "en" ? "translateX(100%)" : "none" }}
      />
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === locale}
          onClick={() => startTransition(() => router.replace(pathname, { locale: l }))}
        >
          {l === "pt-BR" ? "PT" : "EN"}
        </button>
      ))}
    </div>
  );
}

/** Utility row above the header: pick the view (client or barber) and the language. */
export function UtilityBar({ current, always }: { current: "client" | "barber"; always?: boolean }) {
  return (
    <div className={`utility border-b border-line bg-coal ${always ? "" : "hidden xl:block"}`}>
      <div className="wrap flex flex-wrap items-center gap-4 py-2">
        <ViewSwitch current={current} />
        <div className="ml-auto">
          <LangSwitch />
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      // Make everything except the menu inert, so Tab and screen readers stay inside it.
      const hidden: HTMLElement[] = [];
      for (let el = document.getElementById("menu"); el && el !== document.body; el = el.parentElement) {
        for (const sib of el.parentElement?.children ?? []) {
          if (sib !== el && sib instanceof HTMLElement && !sib.inert) {
            sib.inert = true;
            hidden.push(sib);
          }
        }
      }
      // The menu disappears at the desktop breakpoint; close it so the page is not left inert.
      const desktop = window.matchMedia("(min-width: 80rem)");
      const onWide = () => desktop.matches && setOpen(false);
      desktop.addEventListener("change", onWide);
      document.body.style.overflow = "hidden";
      closeBtn.current?.focus();
      wasOpen.current = true;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("keydown", onKey);
        desktop.removeEventListener("change", onWide);
        for (const el of hidden) el.inert = false;
        document.body.style.overflow = "";
      };
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      openBtn.current?.focus();
    }
  }, [open]);

  return (
    <>
    <div className="stripe" aria-hidden />
    <UtilityBar current="client" />
    <header className="sticky top-0 z-40 border-b border-line bg-coal">
      <div className="wrap flex h-[76px] items-center gap-6 xl:h-[92px] xl:justify-between">
        <a
          href="#top"
          className="inline-flex min-h-11 items-center whitespace-nowrap font-display text-xl font-black tracking-tight sm:text-2xl xl:text-[1.75rem]"
          onClick={(e) => rollTo(e, "top")}
        >
          {SHOP_NAME}
        </a>

        <nav aria-label={t("label")} className="hidden items-center justify-center gap-1 xl:flex">
          {LINKS.map((k) => (
            <a key={k} href={`#${k}`} className="nav-link" onClick={(e) => rollTo(e, k)}>
              {t(k)}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-4 xl:ml-0 xl:gap-3">
          <AccountButton className="btn btn-secondary hidden gap-2 !px-3 !text-sm xl:inline-flex xl:!px-4" />
          <MineButton compact className="btn btn-secondary hidden gap-2 !px-3 !text-sm xl:inline-flex xl:!px-4" />
          <BookButton className="btn btn-primary whitespace-nowrap !px-5">
            <span className="xl:hidden">{t("bookShort")}</span>
            <span className="hidden xl:inline">{t("book")}</span>
          </BookButton>
          <button
            ref={openBtn}
            type="button"
            className="btn btn-secondary !min-h-12 !w-12 !p-0 xl:hidden"
            aria-label={t("menu")}
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(true)}
          >
            <Menu size={24} aria-hidden />
          </button>
        </div>
      </div>

      <div
        id="menu"
        className="menu-panel on-dark xl:hidden"
        data-open={open}
        inert={!open}
        role="dialog"
        aria-modal="true"
        aria-label={t("menu")}
      >
        <div className="flex h-[76px] items-center justify-between px-4">
          <span className="font-display text-2xl font-black">{SHOP_NAME}</span>
          <button
            ref={closeBtn}
            type="button"
            className="btn btn-gold !min-h-12 !w-12 !p-0"
            aria-label={t("close")}
            onClick={() => setOpen(false)}
          >
            <X size={24} aria-hidden />
          </button>
        </div>
        <nav aria-label={t("label")} className="flex flex-1 flex-col justify-center gap-2 px-4">
          {LINKS.map((k, i) => (
            <a
              key={k}
              href={`#${k}`}
              className="menu-link font-display text-4xl font-black leading-tight py-1"
              style={{ "--i": i } as React.CSSProperties}
              onClick={(e) => rollTo(e, k, () => setOpen(false))}
            >
              {t(k)}
            </a>
          ))}
        </nav>
        <div className="flex flex-col gap-4 p-4 pb-8">
          <BookButton className="btn btn-gold" onClick={() => setOpen(false)}>
            {t("book")}
          </BookButton>
          <AccountButton className="btn btn-secondary gap-2" onClick={() => setOpen(false)} />
          <MineButton className="btn btn-secondary gap-2" onClick={() => setOpen(false)} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LangSwitch />
            <ViewSwitch current="client" onNavigate={() => setOpen(false)} />
          </div>
        </div>
      </div>
    </header>
    </>
  );
}
