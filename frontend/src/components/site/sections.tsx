"use client";

import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import CountUp from "@/components/reactbits/CountUp";
import Magnet from "@/components/reactbits/Magnet";
import Waves from "@/components/reactbits/Waves";
import type { Award, Certificate, Education, Experience, Portfolio, Profile, Project, SkillGroup, SocialLink, Technology } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { ScrollRevealText, SpotlightCard, Tilt, useMedia, VelocityMarquee } from "./effects";
import { TechGlobe } from "./tech-globe";
import { EASE, FillButton, Lightbox, MaskText, Reveal, RevealItem, SafeImg, SectionHeading, Stagger, Topo, type Zoom } from "./primitives";

const LEVELS: Record<number, string> = { 1: "Learning", 2: "Comfortable", 3: "Strong" };

// ------------------------------------------------------------------ about — bento grid (light)

export function About({ profile, data }: { profile: Profile; data: Portfolio }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  const techCount = data.skills.reduce((n, g) => n + g.technologies.length, 0);
  const stats = [
    { label: "Projects built", value: data.projects.length },
    { label: "Technologies", value: techCount },
    { label: "Certificates & awards", value: data.certificates.length + data.awards.length },
    { label: "Schools", value: data.education.length },
  ].filter((s) => s.value > 0);

  return (
    <section id="about" aria-labelledby="about-title" className="relative scroll-mt-20 bg-paper py-24 text-ink sm:py-32 lg:py-40">
      <Topo tone="light" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeading id="about-title" index="01" label="About" title="About me" />

        <Stagger className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-12" gap={0.09}>
          {/* portrait */}
          <RevealItem className="col-span-2 sm:col-span-1 sm:row-span-2 lg:col-span-4 lg:row-span-3">
            <SpotlightCard className="h-full min-h-[420px] p-0" data-cursor="Me">
              <div ref={ref} className="absolute inset-0 overflow-hidden">
                <motion.div className="absolute -inset-[12%]" style={reduce ? undefined : { y }}>
                  <SafeImg src={profile.photo_url} alt={`Portrait of ${profile.name}`} className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.22,1,.36,1)] group-hover/spot:scale-105" />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
              </div>
              <div className="absolute right-5 bottom-5 left-5 text-white">
                <p className="label text-[#C9D6E6]">Currently</p>
                <p className="mt-1 text-xl font-semibold">{profile.roles[0]}</p>
              </div>
            </SpotlightCard>
          </RevealItem>

          {/* story with scroll-lit words */}
          <RevealItem className="col-span-2 lg:col-span-8">
            <SpotlightCard className="h-full p-6 sm:p-10">
              <p className="label mb-5 text-dim">My story</p>
              <ScrollRevealText
                text={profile.about}
                highlight="text-brand"
                className="text-[1.45rem] leading-snug font-medium tracking-tight text-ink sm:text-3xl lg:text-[2.1rem]"
              />
            </SpotlightCard>
          </RevealItem>

          {/* stats */}
          {stats.map((s, i) => (
            <RevealItem key={s.label} className="lg:col-span-2">
              <SpotlightCard className={cn("flex h-full flex-col justify-between gap-5 p-5 sm:p-6", i === 0 && "bg-ink text-paper")} tone={i === 0 ? "dark" : "light"}>
                <span aria-hidden="true" className={cn("grid h-9 w-9 place-items-center rounded-full text-sm", i === 0 ? "bg-white/10 text-[#C9D6E6]" : "bg-mist text-brand")}>↗</span>
                <div>
                  <p className={cn("text-4xl font-bold tracking-tight tabular-nums sm:text-5xl", i === 0 ? "text-white" : "text-ink")}>
                    <CountUp to={s.value} duration={1.8} trigger="view" />
                  </p>
                  <p className={cn("mt-1 text-sm", i === 0 ? "text-mist" : "text-dim")}>{s.label}</p>
                </div>
              </SpotlightCard>
            </RevealItem>
          ))}

          {/* focus list */}
          {profile.focus_items.length > 0 && (
            <RevealItem className="col-span-2 lg:col-span-8">
              <SpotlightCard className="h-full p-6 sm:p-9">
                <p className="label mb-4 text-dim">What I focus on</p>
                <ol className="grid gap-x-8 sm:grid-cols-2">
                  {profile.focus_items.map((f, i) => (
                    <li key={f} className="group flex items-baseline gap-4 border-b border-ink/10 py-3.5">
                      <span className="text-sm font-semibold text-brand tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-base font-medium text-ink transition-transform duration-500 group-hover:translate-x-1.5 sm:text-lg">{f}</span>
                    </li>
                  ))}
                </ol>
              </SpotlightCard>
            </RevealItem>
          )}
        </Stagger>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ skills (dark)

function Logo({ t, size = "h-7 w-7" }: { t: Technology; size?: string }) {
  const [broken, setBroken] = useState(false);
  if (!t.logo_url || broken) return <span className="text-lg font-bold text-[#8FB0D9]">{t.name[0]}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={t.logo_url}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
      className={cn(size, "object-contain transition-transform duration-500 group-hover/t:scale-110 group-hover/t:-rotate-6", t.invert_logo && "brightness-0 invert")}
    />
  );
}

export function Skills({ groups }: { groups: SkillGroup[] }) {
  const all = useMemo(() => groups.flatMap((g) => g.technologies), [groups]);
  return (
    <section id="skills" aria-labelledby="skills-title" className="relative scroll-mt-20 bg-ink py-24 text-paper sm:py-32 lg:py-40">
      <Topo />
      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-5 sm:px-8 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-10 lg:px-10">
        <div>
          <SectionHeading id="skills-title" index="02" label="Capabilities" title="Skills & tools" tone="dark" className="mb-8 md:mb-10 md:grid-cols-1" />
          <Reveal delay={0.2}>
            <p className="max-w-md text-base leading-relaxed text-mist sm:text-lg">
              {all.length} technologies wired together like a neural network — signals flow between the tools I combine.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-mist">
              <span aria-hidden="true">↔</span> Drag the globe · hover a node
            </p>
          </Reveal>
        </div>
        {all.length > 0 && (
          <Reveal delay={0.1} className="mx-auto w-full max-w-[340px] sm:max-w-[440px] lg:max-w-none">
            <TechGlobe techs={all} />
          </Reveal>
        )}
      </div>

      {/* logo marquee */}
      {all.length > 3 && (
        <div className="relative mt-6 mb-14 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] sm:mb-20">
          <VelocityMarquee baseVelocity={-1.6}>
            {all.map((t) => (
              <span key={t.id} className="group/t mx-2 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 text-base font-medium text-white sm:mx-3 sm:text-lg">
                <Logo t={t} size="h-6 w-6" /> {t.name}
              </span>
            ))}
          </VelocityMarquee>
        </div>
      )}

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
          {groups.map((g, gi) => (
            <Reveal key={g.id} delay={(gi % 2) * 0.1} className={g.technologies.length > 6 ? "md:col-span-2" : undefined}>
              <SpotlightCard tone="dark" className="h-full p-4 sm:p-8 md:p-6 xl:p-8">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <h3 className="text-xl font-semibold text-white sm:text-2xl">{g.name}</h3>
                  <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-mist">{g.technologies.length} tools</span>
                </div>
                <Stagger as="ul" className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5", g.technologies.length > 6 ? "lg:grid-cols-5" : "md:grid-cols-2 xl:grid-cols-3")} gap={0.04}>
                  {g.technologies.map((t) => (
                    <RevealItem as="li" key={t.id}>
                      <div className="group/t flex h-full items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2.5 transition-all sm:gap-3 sm:p-3 duration-500 hover:-translate-y-0.5 hover:border-[#8FB0D9]/40 hover:bg-white/[0.07]">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] sm:h-10 sm:w-10"><Logo t={t} size="h-6 w-6 sm:h-7 sm:w-7" /></span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-white">{t.name}</span>
                          <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-mist/85">
                            <span className="flex gap-0.5" aria-hidden="true">
                              {[1, 2, 3].map((n) => <i key={n} className={cn("h-1 w-2.5 rounded-full", n <= t.level ? "bg-[#8FB0D9]" : "bg-white/15")} />)}
                            </span>
                            <span className="truncate">{LEVELS[t.level] ?? LEVELS[2]}</span>
                          </span>
                        </span>
                      </div>
                    </RevealItem>
                  ))}
                </Stagger>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ education & experience — 3D roadmap + 3D cards (light)

type Entry = { key: string; when?: string; heading: string; sub?: string; body?: string; bullets?: string[]; current?: boolean; kind: string };

/** Milestone marker: a lit 3D sphere with a contact shadow. Its centre anchors the road. */
function Milestone({ current, index }: { current?: boolean; index: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      data-node
      aria-hidden="true"
      className="absolute top-12 left-[13px] z-10 h-7 w-7 -translate-x-1/2 -translate-y-1/2 md:left-1/2 md:h-9 md:w-9"
      initial={reduce ? false : { scale: 0, y: -30 }}
      whileInView={{ scale: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -25% 0px" }}
      transition={{ type: "spring", stiffness: 260, damping: 14 }}
    >
      <span className="absolute -bottom-2 left-1/2 h-2 w-[120%] -translate-x-1/2 rounded-full bg-ink/25 blur-[3px]" />
      <span
        className={cn(
          "absolute inset-0 grid place-items-center rounded-full text-[0.6rem] font-bold text-white shadow-[inset_-3px_-4px_8px_rgba(0,0,0,.35),0_6px_14px_-4px_rgba(17,24,39,.5)] md:text-xs",
          current ? "bg-[radial-gradient(circle_at_32%_28%,#C9D6E6,#5277A5_45%,#1D2939_95%)]" : "bg-[radial-gradient(circle_at_32%_28%,#64748B,#1D2939_55%,#111827_95%)]",
        )}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      {current && <span className="absolute inset-0 animate-ping rounded-full bg-brand/40 motion-reduce:animate-none" />}
    </motion.span>
  );
}

/** A card built as a 3D slab: it swings in from depth on scroll and tilts under the pointer. */
function TimelineCard3D({ e, side, index }: { e: Entry; side: "left" | "right"; index: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const reduce = useReducedMotion();
  const desktop = useMedia("(min-width: 768px)");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 62%"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 22, restDelta: 0.001 });
  const dir = side === "left" ? 1 : -1;
  const enterY = useTransform(p, [0, 1], [desktop ? dir * -42 : -28, 0]);
  const enterX = useTransform(p, [0, 1], [24, 0]);
  const z = useTransform(p, [0, 1], [-320, 0]);
  const opacity = useTransform(p, [0, 0.45], [0, 1]);
  // pointer tilt layered on top of the scroll rotation
  const hx = useSpring(0, { stiffness: 160, damping: 16 }), hy = useSpring(0, { stiffness: 160, damping: 16 });
  const rotateY = useTransform(() => enterY.get() + hy.get());
  const rotateX = useTransform(() => enterX.get() + hx.get());
  const label = e.when ?? e.kind;

  return (
    <li ref={ref} className="relative grid md:grid-cols-2 md:gap-28">
      <Milestone current={e.current} index={index} />
      <div className={cn("pl-12 md:pl-0", side === "right" ? "md:col-start-2" : "md:col-start-1")} style={{ perspective: 1200 }}>
        <motion.div
          className="relative"
          style={reduce ? undefined : { rotateY, rotateX, z, opacity, transformStyle: "preserve-3d" }}
          onPointerMove={(ev) => {
            if (reduce || ev.pointerType !== "mouse") return;
            const b = ev.currentTarget.getBoundingClientRect();
            hy.set(((ev.clientX - b.left) / b.width - 0.5) * 16);
            hx.set(-((ev.clientY - b.top) / b.height - 0.5) * 12);
          }}
          onPointerLeave={() => { hx.set(0); hy.set(0); }}
        >
          {/* depth layers behind the card face */}
          <span aria-hidden="true" className="absolute inset-0 rounded-3xl bg-gradient-to-br from-navy to-ink" style={{ transform: "translateZ(-18px)" }} />
          <span aria-hidden="true" className="absolute inset-0 rounded-3xl bg-navy/60" style={{ transform: "translateZ(-9px)" }} />
          <span aria-hidden="true" className="absolute inset-x-8 -bottom-8 h-10 rounded-full bg-ink/30 blur-2xl" style={{ transform: "translateZ(-60px)" }} />
          <span
            aria-hidden="true"
            className="text-outline pointer-events-none absolute -top-14 text-8xl font-bold [--outline:rgba(29,41,57,0.14)] md:-top-16 md:text-9xl"
            style={{ transform: "translateZ(-70px)", [side === "left" ? "right" : "left"]: "-0.5rem" }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>

          {/* face */}
          <div style={{ transform: "translateZ(0)" }}>
            <SpotlightCard className="p-6 pt-8 sm:p-8 sm:pt-10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy">{e.kind}</span>
                {e.current && <span className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">Current</span>}
              </div>
              <h4 className="mt-4 text-xl font-bold tracking-tight text-ink sm:text-2xl">{e.heading}</h4>
              {e.sub && <p className="mt-1 text-sm font-medium text-dim">{e.sub}</p>}
              {e.body && <p className="mt-3 leading-relaxed text-ink/75">{e.body}</p>}
              {e.bullets && e.bullets.length > 0 && (
                <ul className="mt-4 space-y-2.5">
                  {e.bullets.map((b) => (
                    <li key={b} className="flex gap-3 leading-relaxed text-ink/75">
                      <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </SpotlightCard>
          </div>

          {/* badge floating above the surface */}
          <span
            className="absolute -top-4 left-6 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white shadow-[0_12px_24px_-8px_rgba(17,24,39,.6)]"
            style={{ transform: "translateZ(50px)" }}
          >
            {label}
          </span>
        </motion.div>
      </div>
    </li>
  );
}

function TimelineGroup({ id, title, entries, offset }: { id: string; title: string; entries: Entry[]; offset: number }) {
  return (
    <div id={id} className="scroll-mt-28">
      <Reveal className="relative z-20 mb-16 flex md:justify-center">
        <h3 className="ml-12 inline-flex items-center gap-3 rounded-full bg-ink px-5 py-2.5 text-base font-semibold text-white shadow-[0_14px_30px_-10px_rgba(17,24,39,.6)] sm:text-lg md:ml-0">
          <span className="h-2 w-2 rounded-full bg-[#8FB0D9]" /> {title}
        </h3>
      </Reveal>
      <ol className="space-y-20 md:space-y-24">
        {entries.map((e, i) => <TimelineCard3D key={e.key} e={e} index={i + offset} side={(i + offset) % 2 ? "right" : "left"} />)}
      </ol>
    </div>
  );
}

/** Original top-down luxury sedan (long hood, two-tone body, chrome grille). Points along +x. */
function LuxuryCar({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* headlight beams */}
      <path d="M 26 -7 L 70 -20 L 70 -2 Z M 26 7 L 70 2 L 70 20 Z" fill="url(#car-beam)" />
      {/* shadow */}
      <rect x="-27" y="-12" width="56" height="26" rx="10" fill="#111827" opacity="0.28" transform="translate(2 3)" />
      {/* body: dark navy upper, silver lower sides */}
      <rect x="-27" y="-12" width="54" height="24" rx="9" fill="#C9D2DE" />
      <rect x="-25" y="-10" width="50" height="20" rx="7.5" fill="url(#car-body)" />
      {/* coachline */}
      <path d="M -22 -10.5 L 20 -10.5 M -22 10.5 L 20 10.5" stroke="#E8EDF3" strokeWidth="0.6" opacity="0.8" />
      {/* long hood crease */}
      <path d="M 8 0 L 23 0" stroke="#3B4D66" strokeWidth="0.8" />
      {/* windscreen, roof, rear window */}
      <path d="M 7 -8 L 1 -8.5 L 1 8.5 L 7 8 Q 8.5 0 7 -8 Z" fill="#8FB0D9" opacity="0.85" />
      <rect x="-13" y="-8.5" width="14" height="17" rx="2.5" fill="#1D2939" />
      <rect x="-12" y="-7.5" width="12" height="15" rx="2" fill="#26364d" />
      <path d="M -13 -8 L -18 -7.5 Q -19.5 0 -18 7.5 L -13 8 Z" fill="#8FB0D9" opacity="0.7" />
      {/* mirrors */}
      <rect x="3" y="-13.5" width="3" height="2.5" rx="1" fill="#1D2939" />
      <rect x="3" y="11" width="3" height="2.5" rx="1" fill="#1D2939" />
      {/* chrome grille + headlights */}
      <rect x="25.5" y="-4" width="2" height="8" rx="0.6" fill="#F7F7F5" stroke="#94A3B8" strokeWidth="0.4" />
      <rect x="24" y="-9" width="3" height="3.5" rx="1" fill="#FFF8E1" />
      <rect x="24" y="5.5" width="3" height="3.5" rx="1" fill="#FFF8E1" />
      {/* tail lights */}
      <rect x="-27" y="-8.5" width="2" height="4" rx="0.8" fill="#D4574E" />
      <rect x="-27" y="4.5" width="2" height="4" rx="0.8" fill="#D4574E" />
    </g>
  );
}

/** A winding road through every milestone; it paves itself as you scroll and a light travels along it. */
function Roadmap({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  const reduce = useReducedMotion();
  const desktop = useMedia("(min-width: 768px)");
  const pathRef = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState({ d: "", w: 0, h: 0 });
  const { scrollYProgress } = useScroll({ target: container, offset: ["start 70%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.001 });
  // the car's SVG transform is written directly so it pivots on its own centre (0,0)
  const carRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const build = () => {
      const box = el.getBoundingClientRect();
      const k = box.width / el.offsetWidth || 1; // undo any section-transition scale
      const pts = Array.from(el.querySelectorAll<HTMLElement>("[data-node]")).map((n) => {
        const r = n.getBoundingClientRect();
        return { x: (r.left + r.width / 2 - box.left) / k, y: (r.top + r.height / 2 - box.top) / k };
      });
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!pts.length) return;
      const sway = desktop ? Math.min(170, w * 0.16) : 0;
      let d = `M ${pts[0].x} 0 L ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dy = b.y - a.y, s = i % 2 ? 1 : -1;
        d += ` C ${a.x + s * sway} ${a.y + dy * 0.45}, ${b.x + s * sway} ${b.y - dy * 0.45}, ${b.x} ${b.y}`;
      }
      const lastPt = pts[pts.length - 1];
      d += ` L ${lastPt.x} ${h}`;
      setGeo({ d, w, h });
    };
    const ro = new ResizeObserver(build);
    ro.observe(el);
    build();
    return () => ro.disconnect();
  }, [container, desktop]);

  useEffect(() => progress.on("change", (v) => {
    const p = pathRef.current;
    if (!p || !geo.d) return;
    const len = p.getTotalLength(), at = Math.min(len - 1, Math.max(1, v * len));
    const pt = p.getPointAtLength(at), a = p.getPointAtLength(at - 1), b = p.getPointAtLength(at + 1);
    const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI; // the car steers with the road
    carRef.current?.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${deg})`);
  }), [progress, geo.d]);

  // park the car at the start of the road once the road exists
  useEffect(() => {
    const p = pathRef.current;
    if (!p || !geo.d) return;
    const v = progress.get(), len = p.getTotalLength(), at = Math.min(len - 1, Math.max(1, v * len));
    const pt = p.getPointAtLength(at), a = p.getPointAtLength(at - 1), b = p.getPointAtLength(at + 1);
    carRef.current?.setAttribute("transform", `translate(${pt.x} ${pt.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})`);
  }, [geo.d, progress]);

  if (!geo.d) return null;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`}>
      <defs>
        <linearGradient id="car-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2B3B53" />
          <stop offset="0.5" stopColor="#1D2939" />
          <stop offset="1" stopColor="#111827" />
        </linearGradient>
        <linearGradient id="car-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFF8E1" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF8E1" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="road-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8FB0D9" />
          <stop offset="1" stopColor="#5277A5" />
        </linearGradient>
        <filter id="road-shadow" x="-20%" y="-5%" width="140%" height="110%">
          <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#111827" floodOpacity="0.25" />
        </filter>
      </defs>
      {/* road bed with raised edges */}
      <path d={geo.d} fill="none" stroke="#1D2939" strokeOpacity="0.12" strokeWidth={desktop ? 30 : 18} strokeLinecap="round" filter="url(#road-shadow)" />
      <path d={geo.d} fill="none" stroke="#F7F7F5" strokeWidth={desktop ? 24 : 13} strokeLinecap="round" />
      <path d={geo.d} fill="none" stroke="#1D2939" strokeOpacity="0.07" strokeWidth={desktop ? 24 : 13} strokeLinecap="round" />
      {/* lane markings */}
      <path d={geo.d} fill="none" stroke="#1D2939" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="6 10" />
      {/* paved progress */}
      <motion.path ref={pathRef} d={geo.d} fill="none" stroke="url(#road-lit)" strokeWidth={desktop ? 5 : 4} strokeLinecap="round" style={reduce ? undefined : { pathLength: progress }} />
      {!reduce && (
        <g ref={carRef} transform="translate(-200 -200)">
          <LuxuryCar scale={desktop ? 1.2 : 0.6} />
        </g>
      )}
    </svg>
  );
}

export function Journey({ title, education, experiences }: { title: string; education: Education[]; experiences: Experience[] }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section aria-labelledby="journey-title" className="relative bg-paper py-24 text-ink sm:py-32 lg:py-40">
      <Topo tone="light" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <SectionHeading id="journey-title" index="03" label="Journey" title="Education & experience" />
        <div ref={ref} className="relative space-y-24 pb-10">
          <Roadmap container={ref} />
          {education.length > 0 && (
            <TimelineGroup
              id="education"
              title="Education"
              offset={0}
              entries={education.map((s) => ({ key: `e${s.id}`, kind: "Education", heading: s.short_name, sub: s.full_name, body: s.description, current: s.is_current }))}
            />
          )}
          {experiences.length > 0 && (
            <TimelineGroup
              id="timeline"
              title={title}
              offset={education.length}
              entries={experiences.map((e) => ({ key: `x${e.id}`, kind: "Experience", when: e.period, heading: e.title, bullets: e.items }))}
            />
          )}
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ achievements: 3D folder cards (navy)

function FolderCard({ title, issuer, year, image, href, description, index, onZoom }: {
  title: string; issuer: string; year: string | null; image: string | null; href?: string | null; description?: string | null; index: number; onZoom: (z: Zoom) => void;
}) {
  const reduce = useReducedMotion();
  const touch = useMedia("(hover: none)");
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 150, damping: 18 }), sry = useSpring(ry, { stiffness: 150, damping: 18 });
  const transform = useMotionTemplate`perspective(1100px) rotateX(${srx}deg) rotateY(${sry}deg)`;
  const [hover, setHover] = useState(false);
  const open = hover || (touch && !reduce); // touch screens: show the document peeking out

  return (
    <div className="group/folder">
      <motion.div
        style={reduce ? undefined : { transform }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse") return;
          const b = e.currentTarget.getBoundingClientRect();
          ry.set(((e.clientX - b.left) / b.width - 0.5) * 14);
          rx.set(-((e.clientY - b.top) / b.height - 0.5) * 12);
        }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => { rx.set(0); ry.set(0); setHover(false); }}
        className="relative mt-8 aspect-[5/4] [transform-style:preserve-3d]"
      >
        <div className="absolute inset-0 top-5 rounded-[14px] rounded-tl-none bg-gradient-to-br from-[#2a3a52] to-[#1a2536] shadow-[0_30px_50px_-25px_rgba(0,0,0,.7)] ring-1 ring-white/10" />
        <div className="absolute top-0 left-0 h-7 w-2/5 rounded-t-[12px] bg-[#2a3a52] ring-1 ring-white/10 [clip-path:polygon(0_0,86%_0,100%_100%,0_100%)]" />
        <span className="absolute top-1.5 left-4 text-[0.65rem] font-semibold tracking-[0.18em] text-mist uppercase">No. {String(index + 1).padStart(2, "0")}</span>

        {/* sheets are clipped to the folder's sides and bottom (top left open), so they pop up out of
            the folder's mouth and never slide over its edges on the way in or out */}
        <div className="absolute inset-0 top-5 [clip-path:inset(-200%_0_0_0)]">
          {/* second sheet behind for depth */}
          <motion.span
            aria-hidden="true"
            className="absolute inset-x-8 top-7 bottom-5 rounded-md bg-mist/70"
            animate={reduce ? undefined : open ? { y: -26, rotate: 4 } : { y: 0, rotate: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          />
          <motion.button
            type="button"
            data-cursor="Open"
            disabled={!image}
            onClick={() => image && onZoom({ src: image, alt: title })}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}
            aria-label={`Enlarge ${title}`}
            className="absolute inset-x-5 top-5 bottom-5 overflow-hidden rounded-md bg-paper p-1.5 shadow-xl"
            animate={reduce ? undefined : open ? { y: -48, rotate: -3 } : { y: 0, rotate: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <SafeImg src={image} alt={`${title} certificate`} className="h-full w-full rounded-[3px] object-cover object-top transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover/folder:scale-105" />
          </motion.button>
        </div>

        <motion.div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[50%] origin-bottom rounded-[14px] border border-white/50 bg-gradient-to-b from-[#f1f4f8] to-[#dde5ee] px-5 py-4 shadow-[0_-12px_30px_-12px_rgba(0,0,0,.4)]"
          animate={reduce ? undefined : open ? { rotateX: -28 } : { rotateX: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <div className="flex h-full flex-col justify-end">
            <p className="text-[0.68rem] font-semibold tracking-[0.16em] text-dim uppercase">{issuer}</p>
            <p className="mt-1 line-clamp-2 text-base leading-snug font-bold text-ink sm:text-lg">{title}</p>
          </div>
        </motion.div>
      </motion.div>

      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">{description && <p className="text-sm leading-relaxed text-mist">{description}</p>}</div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {year && <span className="rounded-full border border-white/15 px-3 py-1 font-medium text-mist tabular-nums">{year}</span>}
          {href && (
            <a href={href} target="_blank" rel="noreferrer" className="group/v inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-semibold text-white transition hover:bg-paper hover:text-ink">
              Verify <span aria-hidden="true" className="transition-transform duration-300 group-hover/v:translate-x-0.5 group-hover/v:-translate-y-0.5">↗</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function Credentials({ certificates, awards }: { certificates: Certificate[]; awards: Award[] }) {
  const [zoom, setZoom] = useState<Zoom>(null);
  return (
    <section id="credentials" aria-labelledby="credentials-title" className="relative scroll-mt-20 bg-navy py-24 text-paper sm:py-32 lg:py-40">
      <Topo />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <SectionHeading id="credentials-title" index="04" label="Achievements" title="Certificates & awards" tone="dark" />
        {certificates.length > 0 && (
          <Stagger className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10" gap={0.12}>
            {certificates.map((c, i) => (
              <RevealItem key={`c${c.id}`}>
                <FolderCard index={i} title={c.title} issuer={c.issuer} year={c.year} image={c.image_url} href={c.credential_url} onZoom={setZoom} />
              </RevealItem>
            ))}
          </Stagger>
        )}
        {awards.length > 0 && (
          <>
            <Reveal className="mt-24 mb-6 flex items-center gap-4">
              <h3 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Awards</h3>
              <span className="h-px flex-1 bg-white/15" />
            </Reveal>
            <Stagger className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10" gap={0.12}>
              {awards.map((a, i) => (
                <RevealItem key={`a${a.id}`}>
                  <FolderCard index={i} title={a.title} issuer={a.issuer} year={a.year} image={a.image_url} href={a.url} description={a.description} onZoom={setZoom} />
                </RevealItem>
              ))}
            </Stagger>
          </>
        )}
      </div>
      <Lightbox zoom={zoom} onClose={() => setZoom(null)} />
    </section>
  );
}

// ------------------------------------------------------------------ PORTFOLIO transition + horizontal gallery

function PortfolioIntro({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 0.6], [3, 1]);
  const tracking = useTransform(scrollYProgress, [0, 0.6], ["0.25em", "-0.04em"]);
  const bg = useTransform(scrollYProgress, [0.35, 0.85], ["#111827", "#F7F7F5"]);
  // text flips while the background is mid-grey, so the word never blends into it
  const color = useTransform(scrollYProgress, [0.52, 0.62], ["#F7F7F5", "#111827"]);
  const sub = useTransform(scrollYProgress, [0.55, 0.85], [0, 1]);
  const subY = useTransform(scrollYProgress, [0.55, 0.85], [30, 0]);
  const topo = useTransform(scrollYProgress, [0.35, 0.85], [1, 0]);
  const outline = useTransform(scrollYProgress, [0, 0.6], [0.5, 0]);
  const outlineY = useTransform(scrollYProgress, [0, 0.6], ["-60%", "-120%"]);

  if (reduce) {
    return (
      <div ref={ref} className="bg-paper px-6 pt-28 text-center text-ink">
        <p className="text-[clamp(3rem,15vw,13rem)] leading-none font-bold tracking-tight">PORTFOLIO</p>
      </div>
    );
  }
  return (
    <div ref={ref} className="relative h-[200vh] sm:h-[220vh]">
      <motion.div style={{ backgroundColor: bg, color }} className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden">
        <motion.div style={{ opacity: topo }} className="absolute inset-0"><Topo /></motion.div>
        <motion.p aria-hidden="true" style={{ opacity: outline, y: outlineY }} className="text-outline absolute top-1/2 text-[clamp(3rem,15vw,13rem)] leading-none font-bold whitespace-nowrap">
          PORTFOLIO
        </motion.p>
        <motion.p aria-hidden="true" style={{ scale, letterSpacing: tracking }} className="relative text-[clamp(3rem,15vw,13rem)] leading-none font-bold whitespace-nowrap">
          PORTFOLIO
        </motion.p>
        <motion.p style={{ opacity: sub, y: subY }} className="relative mt-8 rounded-full border border-ink/15 px-5 py-2 text-sm font-medium text-ink">
          06 — {count} selected projects
        </motion.p>
      </motion.div>
    </div>
  );
}

function ProjectSlide({ p, index, onZoom, grid }: { p: Project; index: number; onZoom: (z: Zoom) => void; grid?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <article className={cn("group/p", grid ? "h-full w-full" : "w-[46vw] shrink-0 xl:w-[40vw]")}>
      <Tilt max={5}>
        <div className="overflow-hidden rounded-[1.75rem] border border-ink/[0.08] bg-white p-2.5 shadow-[0_30px_60px_-35px_rgba(17,24,39,.45)] transition-shadow duration-500 group-hover/p:shadow-[0_40px_80px_-30px_rgba(17,24,39,.5)]">
          <motion.button
            type="button"
            data-cursor="View"
            disabled={!p.image_url}
            onClick={() => p.image_url && onZoom({ src: p.image_url, alt: p.name })}
            aria-label={`Enlarge ${p.name} screenshot`}
            className="relative block aspect-[16/11] w-full overflow-hidden rounded-[1.25rem] bg-mist"
            initial={reduce ? false : { clipPath: "inset(0% 100% 0% 0% round 1.25rem)" }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0% round 1.25rem)" }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.3, ease: EASE }}
          >
            <SafeImg src={p.image_url} alt={`${p.name} screenshot`} className="h-full w-full object-cover object-top transition-transform duration-[1.4s] ease-[cubic-bezier(.22,1,.36,1)] group-hover/p:scale-[1.07]" />
            <span className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover/p:opacity-100" />
            <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink backdrop-blur">{p.category}</span>
            <span className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-ink text-sm font-semibold text-white tabular-nums">{String(index + 1).padStart(2, "0")}</span>
          </motion.button>
          <div className="px-3 pt-5 pb-4 sm:px-4">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{p.name}</h3>
              <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/10 text-ink transition-all duration-500 group-hover/p:rotate-45 group-hover/p:border-ink group-hover/p:bg-ink group-hover/p:text-white">↗</span>
            </div>
            <p className="mt-2 line-clamp-3 leading-relaxed text-ink/70">{p.description}</p>
            {p.stack.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {p.stack.map((s) => <li key={s} className="rounded-full bg-mist px-3 py-1 text-xs font-medium text-navy">{s}</li>)}
              </ul>
            )}
            {p.links.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {p.links.map((l) => (
                  <a key={`${l.label}${l.url}`} href={l.url} className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white" {...(l.url.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                    {l.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </Tilt>
    </article>
  );
}

/**
 * Phone/tablet only: the card rises, straightens and scales up in step with the scroll as it
 * enters the viewport (and reverses when scrolling back up).
 */
function ScrollCard({ children, index }: { children: React.ReactNode; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 55%"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const side = index % 2 === 0 ? -1 : 1;
  const y = useTransform(p, [0, 1], [110, 0]);
  const x = useTransform(p, [0, 1], [side * 24, 0]);
  const scale = useTransform(p, [0, 1], [0.86, 1]);
  const rotate = useTransform(p, [0, 1], [side * 4, 0]);
  const rotateX = useTransform(p, [0, 1], [18, 0]);
  const opacity = useTransform(p, [0, 0.6], [0, 1]);
  return (
    <div ref={ref} className="h-full [perspective:1200px]">
      <motion.div style={reduce ? undefined : { y, x, scale, rotate, rotateX, opacity }} className="h-full origin-bottom will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

function GalleryItems({ list, onZoom, grid }: { list: Project[]; onZoom: (z: Zoom) => void; grid?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {list.map((p, i) => (
        <motion.div
          key={p.id}
          layout={!reduce}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          {grid ? (
            <ScrollCard index={i}><ProjectSlide p={p} index={i} onZoom={onZoom} grid /></ScrollCard>
          ) : (
            <ProjectSlide p={p} index={i} onZoom={onZoom} />
          )}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

/** Desktop: the section is pinned and vertical scroll drives the gallery horizontally. */
function PinnedGallery({ list, onZoom }: { list: Project[]; onZoom: (z: Zoom) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);

  useEffect(() => {
    const el = track.current!;
    const measure = () => setDist(Math.max(0, el.scrollWidth - innerWidth));
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, [list]);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, (v) => -v * dist);
  const sx = useSpring(x, { stiffness: 140, damping: 30, restDelta: 0.5 });

  return (
    <div ref={wrap} style={{ height: `calc(100svh + ${dist}px)` }} className="relative">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <motion.div ref={track} style={{ x: sx }} className="flex w-max items-center gap-10 px-10 will-change-transform">
          <GalleryItems list={list} onZoom={onZoom} />
          <div className="flex w-[26vw] shrink-0 items-center justify-center">
            <p className="text-center text-4xl leading-tight font-bold tracking-tight text-ink/45">More<br />coming soon</p>
          </div>
        </motion.div>
        <div className="mx-10 mt-10 flex items-center gap-4">
          <span className="text-sm font-semibold text-ink tabular-nums">01</span>
          <div className="h-0.5 flex-1 overflow-hidden rounded-full bg-ink/10">
            <motion.div style={{ scaleX: scrollYProgress }} className="h-full origin-left rounded-full bg-ink" />
          </div>
          <span className="text-sm font-semibold text-ink tabular-nums">{String(list.length).padStart(2, "0")}</span>
        </div>
      </div>
    </div>
  );
}

/** Pinned horizontal gallery on desktop; a plain grid on phones/tablets and for reduced motion, so every card is visible. */
function HorizontalGallery({ list, onZoom }: { list: Project[]; onZoom: (z: Zoom) => void }) {
  const reduce = useReducedMotion();
  const desktop = useMedia("(min-width: 1024px)");
  if (desktop && !reduce) return <PinnedGallery list={list} onZoom={onZoom} />;
  return (
    <div className="mx-auto grid max-w-7xl gap-5 px-5 pt-2 sm:grid-cols-2 sm:gap-6 sm:px-8 lg:px-10">
      <GalleryItems list={list} onZoom={onZoom} grid />
    </div>
  );
}

export function Projects({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("All");
  const [zoom, setZoom] = useState<Zoom>(null);
  const reduce = useReducedMotion();
  const cats = useMemo(() => ["All", ...new Set(projects.map((p) => p.category))], [projects]);
  const list = projects.filter((p) => filter === "All" || p.category === filter);
  return (
    <section id="projects" aria-label="Portfolio" className="bg-paper text-ink">
      <PortfolioIntro count={projects.length} />
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-5 pt-6 sm:px-8 lg:px-10">
        <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-5xl">
          <MaskText text="Things I’ve designed and built." />
        </h2>
        <div className="no-scrollbar -mx-1 flex max-w-full gap-1 overflow-x-auto rounded-full border border-ink/10 bg-white p-1 shadow-sm" role="group" aria-label="Filter projects">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === filter}
              onClick={() => setFilter(c)}
              className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300", c === filter ? "text-white" : "text-dim hover:text-ink")}
            >
              {c === filter && <motion.span layoutId="filter-pill" className="absolute inset-0 rounded-full bg-ink" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }} />}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="pt-8 pb-24 lg:pb-16">
        <HorizontalGallery list={list} onZoom={setZoom} />
      </div>
      <Lightbox zoom={zoom} onClose={() => setZoom(null)} />
    </section>
  );
}

// ------------------------------------------------------------------ contact (dark)

function Field({ label, name, type = "text", textarea, required }: { label: string; name: string; type?: string; textarea?: boolean; required?: boolean }) {
  const cls = "peer w-full rounded-2xl border border-white/15 bg-white/[0.04] px-5 pt-7 pb-3 text-base text-white placeholder-transparent outline-none transition-colors duration-300 focus:border-[#8FB0D9] focus:bg-white/[0.07] focus-visible:outline-none";
  return (
    <label className="relative block">
      {textarea
        ? <textarea name={name} rows={5} required={required} placeholder={label} className={cn(cls, "resize-none")} />
        : <input name={name} type={type} required={required} placeholder={label} className={cls} />}
      <span className="pointer-events-none absolute top-[1.15rem] left-5 text-base text-mist/90 transition-all duration-300 peer-focus:top-2.5 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-[#8FB0D9] peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-semibold">
        {label}
      </span>
    </label>
  );
}

export function Contact({ profile, links }: { profile: Profile; links: SocialLink[] }) {
  const reduce = useReducedMotion();
  const [sent, setSent] = useState(false);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profile.email) return;
    const f = new FormData(e.currentTarget);
    const subject = encodeURIComponent(`Portfolio enquiry from ${f.get("name")}`);
    const body = encodeURIComponent(`${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`);
    location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
    setSent(true);
  };
  return (
    <footer id="contact" className="relative bg-ink pt-20 text-paper sm:pt-28">
      <Waves
        lineColor="#3E4F68"
        accentColor="#8FB0D9"
        spacing={20}
        amplitude={55}
        rotation={22}
        scale={0.6}
        twist={1.3}
        speed={0.35}
        variation={3}
        mouseRadius={180}
        mouseStrength={0.7}
        fade={0.4}
        opacity={0.5}
      />
      {/* giant marquee */}
      <div className="relative mb-16 sm:mb-24">
        <VelocityMarquee baseVelocity={2}>
          {["Let’s work together", "Say hello"].map((t) => (
            <span key={t} className="mx-6 inline-flex items-center gap-12 text-[clamp(3rem,10vw,8rem)] leading-none font-bold tracking-[-0.04em] text-white">
              {t}
              <span aria-hidden="true" className="text-outline text-[#8FB0D9]">✦</span>
            </span>
          ))}
        </VelocityMarquee>
      </div>

      <div className="relative mx-auto max-w-7xl px-5 pb-10 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <Stagger className="space-y-10" gap={0.1}>
            <RevealItem>
              <p className="label mb-4 flex items-center gap-3 text-mist"><span className="text-[#8FB0D9]">07</span><span className="h-px w-8 bg-mist/40" />Contact</p>
              <h2 className="text-4xl leading-[1.05] font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">Have an idea? <span className="text-[#8FB0D9]">Let’s talk.</span></h2>
            </RevealItem>
            {profile.email && (
              <RevealItem>
                <p className="label mb-3 text-mist">Email</p>
                <a href={`mailto:${profile.email}`} className="group relative inline-block text-xl font-medium break-all text-white sm:text-2xl">
                  {profile.email}
                  <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-100 bg-mist/40 transition-colors duration-500 group-hover:bg-[#8FB0D9]" />
                </a>
              </RevealItem>
            )}
            {links.length > 0 && (
              <RevealItem>
                <p className="label mb-3 text-mist">Find me</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {links.map((l) => (
                    <li key={l.id}>
                      <a href={l.url} target={l.url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-base font-medium text-white transition-all duration-500 hover:border-[#8FB0D9]/50 hover:bg-white/[0.08]">
                        {l.label}
                        <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-[#C9D6E6] transition-all duration-500 group-hover:rotate-45 group-hover:bg-paper group-hover:text-ink">↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </RevealItem>
            )}
          </Stagger>

          {profile.email && (
            <Reveal delay={0.15}>
              <SpotlightCard tone="dark" className="p-6 hover:translate-y-0 sm:p-10">
                <form onSubmit={onSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Your name" name="name" required />
                    <Field label="Email address" name="email" type="email" required />
                  </div>
                  <Field label="Tell me about your project" name="message" textarea required />
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <Magnet padding={30} magnetStrength={5} maxOffset={8}>
                      <button type="submit" className="group/btn relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-paper px-8 py-4 text-sm font-semibold text-ink transition-colors duration-500 hover:text-white active:scale-[0.98]">
                        <span aria-hidden="true" className="absolute inset-0 translate-y-full rounded-full bg-brand transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover/btn:translate-y-0" />
                        <span className="relative">Send message</span>
                        <span aria-hidden="true" className="relative transition-transform duration-500 group-hover/btn:translate-x-1 group-hover/btn:-rotate-45">→</span>
                      </button>
                    </Magnet>
                    <AnimatePresence>
                      {sent && (
                        <motion.p initial={reduce ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="text-sm text-mist">
                          Your email app should open now ✓
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </form>
              </SpotlightCard>
            </Reveal>
          )}
        </div>

        <div className="mt-24 flex flex-col gap-6 border-t border-white/10 pt-8 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-outline text-[clamp(2.5rem,9vw,7rem)] leading-none font-bold tracking-[-0.04em]">{profile.name}</p>
          <div className="flex flex-wrap items-center gap-4 text-sm text-mist">
            <span>© {new Date().getFullYear()} {profile.name}. All rights reserved.</span>
            <FillButton href="#top" variant="outline" className="px-4 py-2 text-xs">Back to top ↑</FillButton>
          </div>
        </div>
      </div>
    </footer>
  );
}
