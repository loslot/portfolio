"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useEffect, useState } from "react";

import { EASE } from "./primitives";

export type NavItem = { id: string; label: string };

/** Floating pill navigation with a sliding active indicator, scroll progress and a mobile menu. */
export function SiteNav({ items }: { items: NavItem[] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | undefined>(undefined);
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  // Tuck the nav away while scrolling down quickly, bring it back on scroll up.
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > 400 && y > prev + 4 && !open);
    if (y < prev - 4) setHidden(false);
  });

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    if (id === "home") scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    else document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };

  const pill = hover ?? active;

  return (
    <>
      <motion.div aria-hidden="true" style={{ scaleX: progress }} className="fixed top-0 left-0 z-[95] h-[2px] w-full origin-left bg-brand" />
      <motion.nav
        aria-label="Portfolio sections"
        initial={reduce ? false : { opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: hidden && !reduce ? -100 : 0 }}
        transition={{ duration: 0.7, delay: hidden ? 0 : 0.2, ease: EASE }}
        className="fixed inset-x-0 top-4 z-50 flex justify-center px-4"
      >
        <div className="flex w-full max-w-fit items-center gap-1 rounded-full border border-white/10 bg-ink/70 p-1.5 shadow-[0_10px_40px_-12px_rgba(17,24,39,.5)] backdrop-blur-md">
          <ul className="hidden lg:flex" onPointerLeave={() => setHover(null)}>
            {items.map((item) => (
              <li key={item.id} className="relative">
                <a
                  href={`#${item.id}`}
                  onClick={go(item.id)}
                  onPointerEnter={() => setHover(item.id)}
                  aria-current={active === item.id ? "true" : undefined}
                  className={`relative z-10 block px-3.5 py-2 text-sm font-medium transition-colors xl:px-4 duration-300 ${pill === item.id ? "text-ink" : "text-mist/85 hover:text-white"}`}
                >
                  {item.label}
                </a>
                {pill === item.id && (
                  <motion.span
                    layoutId="nav-indicator"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-paper"
                  />
                )}
              </li>
            ))}
          </ul>

          <span className="px-4 text-sm font-medium text-white lg:hidden">
            {items.find((i) => i.id === active)?.label ?? "Menu"}
          </span>
          <button
            type="button"
            className="relative grid h-9 w-9 place-items-center rounded-full border border-white/10 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {[0, 1].map((i) => (
              <motion.span
                key={i}
                className="absolute h-px w-4 bg-paper"
                animate={open ? { rotate: i ? -45 : 45, y: 0 } : { rotate: 0, y: i ? 3 : -3 }}
                transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
              />
            ))}
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.ul
              id="mobile-nav"
              initial={reduce ? false : { opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="absolute top-16 right-4 left-4 overflow-hidden rounded-2xl border border-white/10 bg-ink/95 p-2 backdrop-blur-md lg:hidden"
            >
              {items.map((item, i) => (
                <motion.li key={item.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.04 * i, ease: EASE }}>
                  <a
                    href={`#${item.id}`}
                    onClick={go(item.id)}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium ${active === item.id ? "bg-paper text-ink" : "text-mist hover:bg-white/5"}`}
                  >
                    {item.label}
                    <span className="label text-mist/60">{String(i + 1).padStart(2, "0")}</span>
                  </a>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </motion.nav>
    </>
  );
}
