"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

import Magnet from "@/components/reactbits/Magnet";
import Waves from "@/components/reactbits/Waves";
import type { Portfolio, Profile } from "@/lib/api/types";

import { CircularText, Tilt, VelocityMarquee } from "./effects";
import { useIsClient } from "./motion-provider";
import { CvDownload } from "./cv-download";
import { WebSkin } from "./web-skin";
import { EASE, FillButton } from "./primitives";

function useTypedRoles(roles: string[]) {
  // The server can't know the motion preference, so only apply it after hydration.
  const prefersReduced = useReducedMotion();
  const isClient = useIsClient();
  const reduce = !!prefersReduced && isClient;
  const [text, setText] = useState("");
  useEffect(() => {
    if (reduce || !roles.length) return;
    let r = 0, c = 0, del = false, timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const w = roles[r];
      c += del ? -1 : 1;
      setText(w.slice(0, c));
      let wait = del ? 30 : 70;
      if (!del && c === w.length) { del = true; wait = 1800; }
      else if (del && c === 0) { del = false; r = (r + 1) % roles.length; wait = 400; }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 1600);
    return () => clearTimeout(timer);
  }, [roles, reduce]);
  return reduce ? { text: roles[0] ?? "", typing: false } : { text, typing: true };
}

/** Letters rise in one by one, then each one springs up under the pointer. */
function SplitName({ text, delay, className }: { text: string; delay: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={`inline-flex overflow-hidden pb-[0.08em] ${className ?? ""}`} aria-hidden="true">
      {Array.from(text).map((ch, i) => (
        <motion.span
          key={i}
          className="inline-block cursor-default"
          initial={reduce ? false : { y: "105%", rotate: 8 }}
          animate={{ y: "0%", rotate: 0 }}
          transition={{ duration: 1.1, delay: delay + i * 0.045, ease: EASE }}
          whileHover={reduce ? undefined : { y: "-12%", color: "#8FB0D9", transition: { type: "spring", stiffness: 400, damping: 12 } }}
        >
          {ch === " " ? " " : ch}
        </motion.span>
      ))}
    </span>
  );
}

export function Hero({ profile, data }: { profile: Profile; data: Portfolio }) {
  const reduce = useReducedMotion();
  const roles = useTypedRoles(profile.roles);
  const [first, ...rest] = profile.name.split(" ");

  const ref = useRef<HTMLElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const photoBox = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yImg = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const yText = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const rotImg = useTransform(scrollYProgress, [0, 1], [0, -4]);

  // Cursor-following spotlight + portrait parallax.
  const sx = useMotionValue(-999), sy = useMotionValue(-999);
  const spot = useMotionTemplate`radial-gradient(600px circle at ${sx}px ${sy}px, rgba(82,119,165,0.22), transparent 60%)`;
  const px = useSpring(0, { stiffness: 60, damping: 20 });
  const py = useSpring(0, { stiffness: 60, damping: 20 });
  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => { px.set((e.clientX / innerWidth - 0.5) * -16); py.set((e.clientY / innerHeight - 0.5) * -12); };
    addEventListener("pointermove", onMove);
    return () => removeEventListener("pointermove", onMove);
  }, [px, py, reduce]);

  const enter = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 1, delay, ease: EASE } };

  const techCount = data.skills.reduce((n, g) => n + g.technologies.length, 0);
  const chips = [
    { k: "Projects", v: data.projects.length, pos: "top-[8%] -left-6 sm:-left-12", d: 0 },
    { k: "Technologies", v: techCount, pos: "top-[46%] -right-4 sm:-right-10", d: 1.2 },
    { k: "Achievements", v: data.certificates.length + data.awards.length, pos: "bottom-[12%] -left-4 sm:-left-14", d: 2.1 },
  ].filter((c) => c.v > 0);

  return (
    <header
      id="home"
      ref={ref}
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink pb-10 text-paper sm:pb-14"
      onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); sx.set(e.clientX - b.left); sy.set(e.clientY - b.top); }}
    >
      <motion.div aria-hidden="true" className="absolute inset-0 -z-10" initial={reduce ? false : { scale: 1.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 2.4, ease: EASE }}>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,#1D2939_0%,#111827_60%)]" />
        {/* React Bits "Waves": silk-like contour lines that bend around the cursor */}
        <Waves
          lineColor="#4A5D78"
          accentColor="#8FB0D9"
          spacing={18}
          amplitude={60}
          rotation={-18}
          scale={0.55}
          twist={1.4}
          speed={0.45}
          mouseRadius={200}
          mouseStrength={0.8}
          fade={0.35}
          opacity={0.55}
        />
      </motion.div>
      {!reduce && <motion.div aria-hidden="true" style={{ background: spot }} className="pointer-events-none absolute inset-0 -z-10" />}

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-5 pt-28 pb-16 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:gap-10 lg:px-10 lg:pt-24">
        <motion.div style={reduce ? undefined : { y: yText, opacity: fade }} className="relative z-10 order-2 lg:order-1">
          <motion.p {...enter(0.3)} className="mb-6 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/5 py-1.5 pr-4 pl-1.5 text-sm text-mist backdrop-blur">
            <span className="relative grid h-6 w-6 place-items-center rounded-full bg-brand/30">
              <span className="absolute h-2 w-2 animate-ping rounded-full bg-[#8FB0D9] motion-reduce:animate-none" />
              <span className="h-2 w-2 rounded-full bg-[#8FB0D9]" />
            </span>
            Personal portfolio · {new Date().getFullYear()}
          </motion.p>
          <h1 aria-label={profile.name} className="text-[clamp(3.2rem,12vw,9rem)] leading-[0.92] font-bold tracking-[-0.045em]">
            <SplitName text={first} delay={0.45} className="text-white" />
            {rest.length > 0 && (
              <>
                <br />
                <SplitName text={rest.join(" ")} delay={0.7} className="bg-gradient-to-r from-[#8FB0D9] to-[#C9D6E6] bg-clip-text text-transparent" />
              </>
            )}
          </h1>
          <motion.p {...enter(1)} className="mt-7 flex min-h-[2rem] items-center gap-3 text-lg font-medium text-white sm:text-2xl">
            <span aria-hidden="true" className="h-px w-8 bg-[#8FB0D9] sm:w-12" />
            <span className={roles.typing ? "caret" : undefined} aria-live="off">{roles.text}</span>
            <span className="sr-only">{profile.roles.join(", ")}</span>
          </motion.p>
          <motion.p {...enter(1.15)} className="mt-5 max-w-lg text-base leading-relaxed text-mist/90 sm:text-lg">
            {profile.intro}
          </motion.p>
          <motion.div {...enter(1.3)} className="mt-9 flex flex-wrap gap-3">
            <Magnet padding={40} magnetStrength={5} maxOffset={8}>
              <FillButton href="#projects">View portfolio <span aria-hidden="true">→</span></FillButton>
            </Magnet>
            <Magnet padding={40} magnetStrength={5} maxOffset={8}>
              <FillButton href="#contact" variant="outline">Get in touch</FillButton>
            </Magnet>
            <Magnet padding={40} magnetStrength={5} maxOffset={8}>
              <CvDownload data={data} />
            </Magnet>
          </motion.div>
        </motion.div>

        {/* portrait */}
        <motion.div style={reduce ? undefined : { y: yImg, rotate: rotImg }} className="relative order-1 mx-auto w-[78%] max-w-[380px] sm:w-[60%] lg:order-2 lg:w-full lg:max-w-[440px]">
          <Tilt max={6}>
            <motion.div
              ref={portrait}
              data-cursor="Hello"
              className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-navy shadow-[0_50px_100px_-40px_rgba(0,0,0,.8)] ring-1 ring-white/10"
              initial={reduce ? false : { clipPath: "inset(100% 0% 0% 0% round 2rem)" }}
              animate={{ clipPath: "inset(0% 0% 0% 0% round 2rem)" }}
              transition={{ duration: 1.6, delay: 0.2, ease: EASE }}
            >
              <motion.div className="absolute -inset-5" style={reduce ? undefined : { x: px, y: py }}>
                <motion.div ref={photoBox} className="relative h-full w-full" initial={reduce ? false : { scale: 1.4 }} animate={{ scale: 1 }} transition={{ duration: 2.4, delay: 0.2, ease: EASE }}>
                  <span className="absolute inset-0 grid place-items-center text-8xl font-bold text-mist/30">{profile.name[0]}</span>
                  {profile.photo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profile.photo_url} alt={`Portrait of ${profile.name}`} className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" onError={(e) => e.currentTarget.remove()} />
                  )}
                  {profile.photo_url && <WebSkin src={profile.photo_url} hover={portrait} box={photoBox} />}
                </motion.div>
              </motion.div>
              <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
              <p className="absolute right-5 bottom-5 left-5 text-sm font-medium text-white">{profile.roles[0]}</p>
            </motion.div>
          </Tilt>

          {/* floating stat chips */}
          {chips.map((c, i) => (
            <motion.div
              key={c.k}
              className={`absolute ${c.pos} z-10`}
              initial={reduce ? false : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 1.4 + i * 0.15, ease: EASE }}
            >
              <motion.div
                animate={reduce ? undefined : { y: [0, -10, 0] }}
                transition={{ duration: 5, delay: c.d, repeat: Infinity, ease: "easeInOut" }}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-ink/70 px-2 py-1.5 shadow-xl backdrop-blur-md sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-3"
              >
                <span className="text-sm font-bold text-white sm:text-2xl">{String(c.v).padStart(2, "0")}</span>
                <span className="text-[0.6rem] leading-tight font-medium text-mist sm:text-xs">{c.k}</span>
              </motion.div>
            </motion.div>
          ))}

          {/* rotating badge */}
          <motion.a
            href="#about"
            aria-label="Scroll to about"
            data-cursor="Scroll"
            className="absolute -right-3 -bottom-8 z-20 grid h-24 w-24 place-items-center rounded-full bg-paper text-ink shadow-2xl sm:-right-8 sm:h-32 sm:w-32"
            initial={reduce ? false : { opacity: 0, scale: 0.5, rotate: -90 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1.2, delay: 1.6, ease: EASE }}
          >
            <CircularText text="Scroll down · Explore more · " className="absolute inset-2 sm:inset-3" />
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-paper sm:h-11 sm:w-11">↓</span>
          </motion.a>
        </motion.div>
      </div>

      {/* velocity marquee of roles */}
      {profile.roles.length > 0 && (
        <div className="relative z-10 border-y border-white/10 bg-white/[0.04] py-4 backdrop-blur-sm sm:py-5">
          <VelocityMarquee baseVelocity={-2.5}>
            {profile.roles.map((r) => (
              <span key={r} className="mx-6 inline-flex items-center gap-12 text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                {r}
                <span aria-hidden="true" className="text-[#8FB0D9]">✦</span>
              </span>
            ))}
          </VelocityMarquee>
        </div>
      )}
    </header>
  );
}
