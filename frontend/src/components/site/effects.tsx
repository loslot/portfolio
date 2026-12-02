"use client";

/*
 * Interaction primitives, adapted from React Bits (ScrollVelocity, CircularText, SpotlightCard,
 * ScrollReveal, TiltedCard) and Magic UI patterns — reimplemented on Motion so the site ships a
 * single animation library.
 */
import {
  motion, useAnimationFrame, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia(query).matches,
    () => false,
  );
}

const wrap = (min: number, max: number, v: number) => { const r = max - min; return ((((v - min) % r) + r) % r) + min; };

/** Infinite marquee whose speed and direction react to scroll velocity (React Bits "ScrollVelocity"). */
export function VelocityMarquee({ children, baseVelocity = -3, className }: { children: ReactNode; baseVelocity?: number; className?: string }) {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-25, 0, v)}%`);
  const dir = useRef(1);
  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1; else if (f > 0) dir.current = 1;
    move += dir.current * move * f;
    baseX.set(baseX.get() + move);
  });
  return (
    <div className={cn("overflow-hidden whitespace-nowrap", className)}>
      <motion.div className="flex w-max" style={{ x }}>
        {[0, 1, 2, 3].map((i) => <div key={i} aria-hidden={i > 0} className="flex shrink-0">{children}</div>)}
      </motion.div>
    </div>
  );
}

/** Text set on a rotating circle, spinning faster while the page scrolls (React Bits "CircularText"). */
export function CircularText({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  const rot = useMotionValue(0);
  const { scrollY } = useScroll();
  const vel = useVelocity(scrollY);
  useAnimationFrame((_, d) => {
    if (reduce) return;
    rot.set(rot.get() + (d / 1000) * (14 + Math.min(Math.abs(vel.get()) / 25, 120)));
  });
  const chars = Array.from(text);
  return (
    <motion.div style={{ rotate: rot }} className={cn("relative rounded-full", className)} aria-hidden="true">
      {chars.map((c, i) => (
        <span
          key={i}
          className="absolute inset-0 text-center text-[0.62rem] font-semibold tracking-[0.1em] uppercase sm:text-xs"
          style={{ transform: `rotate(${(360 / chars.length) * i}deg)` }}
        >
          {c}
        </span>
      ))}
    </motion.div>
  );
}

/** Card with a pointer-following spotlight and glowing border (React Bits "SpotlightCard"). */
export function SpotlightCard({ children, className, tone = "light", as = "div", ...rest }: {
  children: ReactNode; className?: string; tone?: "light" | "dark"; as?: "div" | "article" | "li";
} & React.HTMLAttributes<HTMLElement>) {
  const mx = useMotionValue(-400), my = useMotionValue(-400);
  const glow = tone === "dark" ? "rgba(143,176,217,0.16)" : "rgba(82,119,165,0.12)";
  const ring = tone === "dark" ? "rgba(143,176,217,0.55)" : "rgba(82,119,165,0.45)";
  const bg = useMotionTemplate`radial-gradient(420px circle at ${mx}px ${my}px, ${glow}, transparent 65%)`;
  const border = useMotionTemplate`radial-gradient(260px circle at ${mx}px ${my}px, ${ring}, transparent 70%)`;
  const Comp = as === "article" ? motion.article : as === "li" ? motion.li : motion.div;
  return (
    <Comp
      {...(rest as object)}
      onPointerMove={(e: React.PointerEvent<HTMLElement>) => {
        const b = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - b.left); my.set(e.clientY - b.top);
      }}
      onPointerLeave={() => { mx.set(-400); my.set(-400); }}
      className={cn(
        "group/spot relative isolate overflow-hidden rounded-3xl border transition-[transform,box-shadow] duration-500 hover:-translate-y-1",
        tone === "dark"
          ? "border-white/10 bg-white/[0.04] hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]"
          : "border-ink/[0.08] bg-white hover:shadow-[0_30px_60px_-30px_rgba(29,41,57,.35)]",
        className,
      )}
    >
      <motion.span aria-hidden="true" style={{ background: bg }} className="pointer-events-none absolute inset-0 -z-10" />
      {/* masked gradient border */}
      <motion.span
        aria-hidden="true"
        style={{ background: border }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-px opacity-0 transition-opacity duration-500 [mask-composite:exclude] [mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] group-hover/spot:opacity-100"
      />
      {children}
    </Comp>
  );
}

/** Perspective tilt that follows the pointer (React Bits "TiltedCard"). */
export function Tilt({ children, className, max = 8 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 160, damping: 18 }), ry = useSpring(0, { stiffness: 160, damping: 18 });
  const transform = useMotionTemplate`perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  return (
    <motion.div
      className={className}
      style={reduce ? undefined : { transform }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const b = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - b.left) / b.width - 0.5) * max * 2);
        rx.set(-((e.clientY - b.top) / b.height - 0.5) * max * 2);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}
    >
      {children}
    </motion.div>
  );
}

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** Paragraph whose words light up as it scrolls through the viewport (React Bits "ScrollReveal"). */
export function ScrollRevealText({ text, className, highlight }: { text: string; className?: string; highlight?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  // `[[phrase]]` markers become highlighted words.
  const tokens: { w: string; hi: boolean }[] = [];
  text.split(/(\[\[.+?\]\])/g).forEach((part) => {
    const hi = part.startsWith("[[") && part.endsWith("]]");
    (hi ? part.slice(2, -2) : part).split(/\s+/).filter(Boolean).forEach((w) => tokens.push({ w, hi }));
  });
  return (
    <p ref={ref} className={className} aria-label={text.replace(/\[\[|\]\]/g, "")}>
      {tokens.map((t, i) => (
        <span key={i} aria-hidden="true" className={t.hi ? highlight : undefined}>
          {reduce ? `${t.w} ` : <Word word={t.w} progress={scrollYProgress} range={[i / tokens.length, Math.min(1, (i + 1) / tokens.length + 0.05)]} />}
        </span>
      ))}
    </p>
  );
}

/**
 * Section-to-section transition: as the next section slides over this one, this one
 * recedes (scales down, dims and rounds its corners).
 */
export function Scene({ children, className, tone = "dark", overlap = true, recede = true }: { children: ReactNode; className?: string; tone?: "dark" | "light"; overlap?: boolean; recede?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["end end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  const radius = useTransform(scrollYProgress, [0, 0.4], [0, 40]);
  const dim = useTransform(scrollYProgress, [0, 1], [0, tone === "dark" ? 0.5 : 0.35]);
  return (
    <div ref={ref} className={cn("relative", overlap && "-mt-8 sm:-mt-12", className)}>
      <motion.div
        style={reduce || !recede ? undefined : { scale, borderBottomLeftRadius: radius, borderBottomRightRadius: radius }}
        className={cn("relative origin-bottom overflow-clip", overlap && "rounded-t-[2rem] shadow-[0_-30px_60px_-30px_rgba(0,0,0,.35)] sm:rounded-t-[3rem]")}
      >
        {children}
        {!reduce && recede && <motion.div aria-hidden="true" style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-ink" />}
      </motion.div>
    </div>
  );
}

/** Soft ring that trails the pointer and grows over interactive elements (desktop only). */
export function Cursor() {
  const fine = useMedia("(pointer: fine)");
  const reduce = useReducedMotion();
  const x = useSpring(-100, { stiffness: 500, damping: 40, mass: 0.4 });
  const y = useSpring(-100, { stiffness: 500, damping: 40, mass: 0.4 });
  const [label, setLabel] = useState<string | null>(null);
  const [hot, setHot] = useState(false);
  useEffect(() => {
    if (!fine || reduce) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX); y.set(e.clientY);
      const t = (e.target as Element | null)?.closest?.("a, button, [data-cursor], input, textarea");
      setHot(!!t);
      setLabel(t?.getAttribute("data-cursor") ?? null);
    };
    addEventListener("pointermove", move);
    return () => removeEventListener("pointermove", move);
  }, [fine, reduce, x, y]);
  if (!fine || reduce) return null;
  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      className="pointer-events-none fixed top-0 left-0 z-[100] mix-blend-difference"
    >
      <motion.div
        animate={{ width: label ? 84 : hot ? 46 : 14, height: label ? 84 : hot ? 46 : 14, opacity: 1 }}
        initial={{ opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
        className="grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[0.7rem] font-semibold tracking-widest text-black uppercase"
      >
        {label}
      </motion.div>
    </motion.div>
  );
}
