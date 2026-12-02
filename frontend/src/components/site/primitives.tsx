"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { useIsClient } from "./motion-provider";

import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Container that staggers its <RevealItem> children when it scrolls into view. */
export function Stagger({ children, className, gap = 0.08, as = "div" }: { children: ReactNode; className?: string; gap?: number; as?: "div" | "ul" | "ol" }) {
  const reduce = useReducedMotion();
  const Comp = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
  return (
    <Comp
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </Comp>
  );
}

export const revealItem: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE } },
};

export function RevealItem({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" }) {
  const Comp = as === "li" ? motion.li : motion.div;
  return <Comp variants={revealItem} className={className}>{children}</Comp>;
}

/** Fades/slides a block in once it enters the viewport. */
export function Reveal({ children, className, delay = 0, y = 32 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 1, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Word-by-word masked reveal for headings (each word slides up from behind a clip). */
export function MaskText({ text, className, delay = 0, onLoad = false }: { text: string; className?: string; delay?: number; onLoad?: boolean }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  const trigger = onLoad ? { animate: "show" } : { whileInView: "show", viewport: { once: true, margin: "0px 0px -10% 0px" } };
  return (
    <motion.span
      className={cn("inline", className)}
      aria-label={text}
      initial={reduce ? false : "hidden"}
      {...trigger}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: delay } } }}
    >
      {words.map((w, i) => (
        <Fragment key={i}>
        <span aria-hidden="true" className="inline-block overflow-hidden pb-[0.12em] align-top -mb-[0.12em]">
          <motion.span
            className="inline-block"
            variants={{ hidden: { y: "110%" }, show: { y: "0%", transition: { duration: 1, ease: EASE } } }}
          >
            {w}
          </motion.span>
        </span>
        {i < words.length - 1 && " "}
        </Fragment>
      ))}
    </motion.span>
  );
}

type Tone = "dark" | "light";

/** Editorial section header: small uppercase metadata + large bold title. */
export function SectionHeading({ index, label, title, tone = "light", id, className }: { index: string; label: string; title: string; tone?: Tone; id?: string; className?: string }) {
  return (
    <div className={cn("mb-14 grid gap-6 md:mb-20 md:grid-cols-[180px_1fr] md:items-end", className)}>
      <Reveal y={12}>
        <p className={cn("label flex items-center gap-3", tone === "dark" ? "text-mist/80" : "text-dim")}>
          <span className={tone === "dark" ? "text-[#8FB0D9]" : "text-brand"}>{index}</span>
          <span className={cn("h-px w-8", tone === "dark" ? "bg-mist/40" : "bg-ink/25")} />
          {label}
        </p>
      </Reveal>
      <h2 id={id} className={cn("text-4xl leading-[1.02] font-bold tracking-tight sm:text-6xl md:text-7xl", tone === "dark" ? "text-white" : "text-ink")}>
        <MaskText text={title} />
      </h2>
    </div>
  );
}

// Deterministic, very soft topographic contour lines.
const TOPO = (() => {
  const paths: string[] = [];
  const centers = [[220, 260], [880, 620], [1180, 120]];
  centers.forEach(([cx, cy], c) => {
    for (let r = 1; r <= 9; r++) {
      const pts: string[] = [];
      for (let k = 0; k <= 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        const wobble = 1 + 0.14 * Math.sin(a * 3 + c * 1.7 + r * 0.35) + 0.07 * Math.sin(a * 5 - r * 0.6 + c);
        const rr = r * 46 * wobble;
        pts.push(`${(cx + Math.cos(a) * rr * 1.25).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
      }
      paths.push(`M${pts.join("L")}Z`);
    }
  });
  return paths;
})();

export function Topo({ className, tone = "dark" }: { className?: string; tone?: Tone }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1400 800" preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}>
      <g fill="none" stroke={tone === "dark" ? "#E8EDF3" : "#1D2939"} strokeOpacity={tone === "dark" ? 0.06 : 0.07} strokeWidth="1">
        {TOPO.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}

/** Renders `[[text]]` as a highlighted phrase. */
export function Highlighted({ text, className = "text-brand" }: { text: string; className?: string }) {
  const parts = text.split(/(\[\[.+?\]\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[[") && p.endsWith("]]") ? <span key={i} className={className}>{p.slice(2, -2)}</span> : <Fragment key={i}>{p}</Fragment>,
      )}
    </>
  );
}

/** Image with a tasteful fallback when the file is missing. */
export function SafeImg({ src, alt, className, fallbackClassName }: { src: string | null; alt: string; className?: string; fallbackClassName?: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return <span className={cn("label grid h-full w-full place-items-center text-dim", fallbackClassName)}>{alt}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- images may be uploads or external URLs
  return <img src={src} alt={alt} loading="lazy" className={className} onError={() => setBroken(true)} />;
}

export type Zoom = { src: string; alt: string } | null;

export function Lightbox({ zoom, onClose }: { zoom: Zoom; onClose: () => void }) {
  const reduce = useReducedMotion();
  const client = useIsClient();
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [zoom, onClose]);
  if (!client) return null;
  // Portalled so transformed ancestors (section transitions) can't trap the fixed overlay.
  return createPortal(
    <AnimatePresence>
      {zoom && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${zoom.alt} preview`}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/90 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.img
            src={zoom.src}
            alt={zoom.alt}
            className="max-h-full max-w-full rounded-sm shadow-2xl"
            initial={reduce ? false : { scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={reduce ? undefined : { scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          />
          <button type="button" onClick={onClose} className="label absolute top-6 right-6 rounded-full border border-mist/30 px-4 py-2 text-mist transition hover:bg-mist hover:text-ink">
            Close
          </button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Pill button with a sliding fill on hover. */
type FillStyle = { variant?: "solid" | "outline"; tone?: Tone };

function fillClasses({ variant = "solid", tone = "dark" }: FillStyle, className?: string) {
  const solid = variant === "solid";
  return {
    root: cn(
      "group/btn relative inline-flex items-center gap-2 overflow-hidden rounded-full px-7 py-3.5 text-sm font-medium transition-colors duration-500 active:scale-[0.98]",
      solid
        ? tone === "dark" ? "bg-paper text-ink hover:text-white" : "bg-ink text-paper hover:text-white"
        : tone === "dark" ? "border border-mist/30 text-paper hover:text-ink" : "border border-ink/20 text-ink hover:text-white",
      className,
    ),
    fill: cn(
      "absolute inset-0 translate-y-full rounded-full transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover/btn:translate-y-0",
      solid ? "bg-brand" : tone === "dark" ? "bg-paper" : "bg-ink",
    ),
  };
}

export function FillButton({ href, children, variant, tone, className, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & FillStyle) {
  const c = fillClasses({ variant, tone }, className);
  return (
    <a href={href} {...rest} className={c.root}>
      <span aria-hidden="true" className={c.fill} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </a>
  );
}

/** Same look as FillButton, for actions that are not links. */
export function FillActionButton({ children, variant, tone, className, type = "button", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & FillStyle) {
  const c = fillClasses({ variant, tone }, className);
  return (
    <button type={type} {...rest} className={c.root}>
      <span aria-hidden="true" className={c.fill} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
