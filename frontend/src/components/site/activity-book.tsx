"use client";

/*
 * Social activities as a modern 3D photo book (an editorial "lookbook"). One book holds every
 * activity photo: open the cover, then turn the pages (click a page, swipe, use the arrow keys,
 * the buttons, the progress scrubber, or jump from the index). Each leaf is a real two-sided
 * sheet that rotates around the spine.
 */
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { ActivityPhoto, Profile } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { Lightbox, SectionHeading, Topo, type Zoom } from "./primitives";

type PageKind =
  | { kind: "cover" }
  | { kind: "contents" }
  | { kind: "photo"; photo: ActivityPhoto; n: number }
  | { kind: "blank" }
  | { kind: "end" }
  | { kind: "back" };

type Side = "front" | "back";
const TURN = { duration: 1, ease: [0.645, 0.045, 0.355, 1] as const };
const pad = (n: number) => String(n).padStart(2, "0");

/** Leaves to turn so that page index `p` is visible. */
const spreadFor = (p: number) => (p % 2 === 0 ? p / 2 : (p + 1) / 2);

// ------------------------------------------------------------------ page faces

function Paper({ side, children, className }: { side: Side; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden bg-white", side === "front" ? "rounded-r-2xl" : "rounded-l-2xl", className)}>
      {children}
      {/* soft gutter shadow along the spine */}
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-y-0 z-10 w-[12%]", side === "front" ? "left-0 bg-gradient-to-r" : "right-0 bg-gradient-to-l", "from-ink/[0.14] via-ink/[0.04] to-transparent")}
      />
    </div>
  );
}

function ZoomButton({ photo, onZoom, className }: { photo: ActivityPhoto; onZoom: (z: Zoom) => void; className?: string }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); onZoom({ src: photo.image_url, alt: photo.title }); }}
      aria-label={`Enlarge photo: ${photo.title}`}
      className={cn("z-20 grid h-8 w-8 place-items-center rounded-full bg-white/85 text-ink shadow-lg backdrop-blur transition hover:scale-110 hover:bg-white sm:h-9 sm:w-9", className)}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
    </button>
  );
}

/** Two editorial layouts, alternating: full-bleed with overlaid text, and framed photo with a big numeral. */
function PhotoPage({ p, side, total, onZoom }: { p: Extract<PageKind, { kind: "photo" }>; side: Side; total: number; onZoom: (z: Zoom) => void }) {
  const { photo, n } = p;
  const bleed = n % 2 === 1;

  if (bleed) {
    return (
      <Paper side={side}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.image_url} alt={photo.title} loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-ink/20" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-[7%]">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[0.55rem] font-semibold tracking-[0.18em] text-white uppercase ring-1 ring-white/25 backdrop-blur-md sm:text-[0.65rem]">
            {photo.date ?? "Moment"}
          </span>
          <ZoomButton photo={photo} onZoom={onZoom} />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-[7%] text-white">
          <p className="text-[2.2rem] leading-none font-bold tracking-[-0.04em] text-white/25 tabular-nums sm:text-6xl lg:text-7xl">{pad(n)}</p>
          <p className="mt-1 text-sm leading-tight font-bold tracking-tight sm:text-xl lg:text-2xl">{photo.title}</p>
          {photo.caption && <p className="mt-1.5 line-clamp-2 text-[0.65rem] leading-snug text-white/80 sm:text-sm">{photo.caption}</p>}
        </div>
      </Paper>
    );
  }

  return (
    <Paper side={side}>
      <div className="flex h-full flex-col p-[7%]">
        <div className="flex items-start justify-between">
          <p className="text-[2.2rem] leading-[0.85] font-bold tracking-[-0.05em] text-ink tabular-nums sm:text-6xl lg:text-7xl">{pad(n)}</p>
          <p className="pt-1 text-[0.55rem] font-semibold tracking-[0.18em] text-dim uppercase sm:text-[0.65rem]">{pad(n)} / {pad(total)}</p>
        </div>
        <div className="relative mt-[6%] min-h-0 flex-1 overflow-hidden rounded-xl bg-mist">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.image_url} alt={photo.title} loading="lazy" draggable={false} className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover/book:scale-[1.03]" />
          <ZoomButton photo={photo} onZoom={onZoom} className="absolute top-3 right-3" />
        </div>
        <div className="mt-[5%] grid grid-cols-[1fr_auto] items-end gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm leading-tight font-bold tracking-tight text-ink sm:text-lg lg:text-xl">{photo.title}</p>
            {photo.caption && <p className="mt-1 line-clamp-2 text-[0.65rem] leading-snug text-ink/65 sm:text-sm">{photo.caption}</p>}
          </div>
          {photo.date && <span className="rounded-full bg-ink px-2.5 py-1 text-[0.55rem] font-semibold text-white sm:text-xs">{photo.date}</span>}
        </div>
      </div>
    </Paper>
  );
}

function Face({ page, side, photos, profile, onZoom, onJump }: {
  page: PageKind; side: Side; photos: ActivityPhoto[]; profile: Profile; onZoom: (z: Zoom) => void; onJump: (n: number) => void;
}) {
  switch (page.kind) {
    case "cover": {
      const first = photos[0];
      const years = photos.map((p) => p.date?.match(/\d{4}/)?.[0]).filter(Boolean) as string[];
      const range = years.length ? (Math.min(...years.map(Number)) === Math.max(...years.map(Number)) ? years[0] : `${Math.min(...years.map(Number))}–${Math.max(...years.map(Number))}`) : "";
      return (
        <div className="absolute inset-0 overflow-hidden rounded-r-2xl bg-ink text-white">
          {first && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={first.image_url} alt="" draggable={false} className="absolute inset-0 h-full w-full scale-105 object-cover opacity-80" />
          )}
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/30" />
          {/* glossy sheen + hinge groove */}
          <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,.14)_48%,transparent_60%)]" />
          <span aria-hidden="true" className="absolute inset-y-0 left-[5%] w-px bg-white/20 shadow-[1px_0_0_rgba(0,0,0,.35)]" />
          <div className="relative flex h-full flex-col justify-between p-[9%] pl-[12%]">
            <div className="flex items-center justify-between text-[0.55rem] font-semibold tracking-[0.25em] uppercase sm:text-xs">
              <span>Vol. 01</span>
              <span className="text-white/75">{range}</span>
            </div>
            <div>
              <p className="text-[0.6rem] font-semibold tracking-[0.25em] text-[#C9D6E6] uppercase sm:text-xs">Social activities</p>
              <p className="mt-2 text-[2rem] leading-[0.9] font-bold tracking-[-0.045em] sm:text-6xl lg:text-7xl">Moments<br />beyond<br />code.</p>
              <div className="mt-[8%] inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[0.6rem] font-semibold ring-1 ring-white/25 backdrop-blur-md sm:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8FB0D9]" />
                {photos.length} moments · {profile.name}
              </div>
            </div>
          </div>
        </div>
      );
    }
    case "contents":
      return (
        <Paper side={side}>
          <div className="flex h-full flex-col p-[8%]">
            <p className="text-[0.55rem] font-semibold tracking-[0.25em] text-dim uppercase sm:text-xs">Index</p>
            <p className="mt-1 text-xl leading-none font-bold tracking-[-0.03em] text-ink sm:text-4xl">All moments</p>
            <div className="mt-[7%] grid min-h-0 flex-1 auto-rows-min grid-cols-3 content-start gap-[4%]">
              {photos.slice(0, 9).map((ph, i) => (
                <button
                  key={ph.id}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onPointerUp={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); onJump(i + 1); }}
                  aria-label={`Go to ${ph.title}`}
                  className="group/thumb relative aspect-square overflow-hidden rounded-lg bg-mist"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ph.image_url} alt="" draggable={false} className="h-full w-full object-cover transition-transform duration-500 group-hover/thumb:scale-110" />
                  <span className="absolute inset-0 bg-ink/0 transition-colors group-hover/thumb:bg-ink/30" />
                  <span className="absolute bottom-1 left-1 rounded-md bg-white/90 px-1 text-[0.5rem] font-bold text-ink tabular-nums sm:text-[0.65rem]">{pad(i + 1)}</span>
                </button>
              ))}
            </div>
            <p className="mt-[5%] text-[0.55rem] text-dim sm:text-xs">{photos.length > 9 ? `+${photos.length - 9} more inside · ` : ""}Tap a photo to jump</p>
          </div>
        </Paper>
      );
    case "photo":
      return <PhotoPage p={page} side={side} total={photos.length} onZoom={onZoom} />;
    case "end":
      return (
        <Paper side={side}>
          <div className="flex h-full flex-col justify-between p-[9%]">
            <p className="text-[0.55rem] font-semibold tracking-[0.25em] text-dim uppercase sm:text-xs">Fin.</p>
            <div>
              <p className="text-2xl leading-[0.95] font-bold tracking-[-0.04em] text-ink sm:text-5xl">Thanks for<br />flipping<br />through.</p>
              <p className="mt-3 text-[0.65rem] text-dim sm:text-sm">More moments coming soon.</p>
            </div>
            <span aria-hidden="true" className="h-1 w-12 rounded-full bg-brand" />
          </div>
        </Paper>
      );
    case "back":
      return (
        <div className="absolute inset-0 overflow-hidden rounded-l-2xl bg-ink">
          <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(245deg,transparent_35%,rgba(255,255,255,.08)_48%,transparent_60%)]" />
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid h-14 w-14 place-items-center rounded-full text-xl font-bold text-white ring-1 ring-white/25 sm:h-20 sm:w-20 sm:text-3xl">{profile.name[0]}</span>
          </div>
          <p className="absolute right-0 bottom-[8%] left-0 text-center text-[0.55rem] font-semibold tracking-[0.3em] text-white/60 uppercase sm:text-xs">{profile.name} · Vol. 01</p>
        </div>
      );
    default:
      return <Paper side={side} />;
  }
}

// ------------------------------------------------------------------ a leaf (one sheet, two faces)

function Leaf({ index, count, flipped, front, back }: { index: number; count: number; flipped: boolean; front: ReactNode; back: ReactNode }) {
  const reduce = useReducedMotion();
  const rot = useMotionValue(flipped ? -180 : 0);
  // stacking follows the angle: a sheet in motion rides on top, settled sheets stack per side
  const zIndex = useTransform(rot, (v) => (v < -0.5 && v > -179.5 ? 500 : v <= -90 ? index + 1 : count - index));
  const shadeFront = useTransform(rot, [0, -90], [0, 0.5]);
  const shadeBack = useTransform(rot, [-90, -180], [0.5, 0]);
  const lift = useTransform(rot, [0, -90, -180], [0, 50, 0]); // the sheet rises off the block mid-turn

  useEffect(() => {
    const target = flipped ? -180 : 0;
    if (rot.get() === target) return;
    const ctl = animate(rot, target, reduce ? { duration: 0 } : TURN);
    return () => ctl.stop();
  }, [flipped, reduce, rot]);

  return (
    <motion.div className="absolute inset-y-0 right-0 left-1/2 origin-left" style={{ rotateY: rot, z: lift, zIndex, transformStyle: "preserve-3d" }}>
      <div className="absolute inset-0 [backface-visibility:hidden]">
        {front}
        <motion.span aria-hidden="true" style={{ opacity: shadeFront }} className="pointer-events-none absolute inset-0 rounded-r-2xl bg-gradient-to-l from-ink/90 to-ink/20" />
      </div>
      <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: "rotateY(180deg)" }}>
        {back}
        <motion.span aria-hidden="true" style={{ opacity: shadeBack }} className="pointer-events-none absolute inset-0 rounded-l-2xl bg-gradient-to-r from-ink/90 to-ink/20" />
      </div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ the book

export function ActivityBook({ photos, profile }: { photos: ActivityPhoto[]; profile: Profile }) {
  const reduce = useReducedMotion();
  const [zoom, setZoom] = useState<Zoom>(null);

  // cover, index, photos…, end page, back cover — two faces per leaf
  const pages = useMemo<PageKind[]>(() => {
    const list: PageKind[] = [{ kind: "cover" }, { kind: "contents" }, ...photos.map((photo, i) => ({ kind: "photo" as const, photo, n: i + 1 }))];
    list.push({ kind: "end" });
    if (list.length % 2 === 0) list.push({ kind: "blank" });
    list.push({ kind: "back" }); // the back cover lands on the back face of the last leaf
    return list;
  }, [photos]);
  const leaves = pages.length / 2;
  const [current, setCurrent] = useState(0); // number of leaves turned
  const next = useCallback(() => setCurrent((c) => Math.min(leaves, c + 1)), [leaves]);
  const prev = useCallback(() => setCurrent((c) => Math.max(0, c - 1)), []);
  const jump = useCallback((n: number) => setCurrent(spreadFor(n + 1)), []); // photo n lives at page n + 1

  const shift = current === 0 ? "-25%" : current === leaves ? "25%" : "0%"; // closed books sit centred

  const tx = useSpring(0, { stiffness: 120, damping: 18 }), ty = useSpring(0, { stiffness: 120, damping: 18 });
  const rotateX = useTransform(() => 12 + tx.get());
  const rotateY = useTransform(() => ty.get());
  const swipe = useRef<number | null>(null);

  const status = current === 0 ? "Cover" : current === leaves ? "Back cover" : `${pad(current)} / ${pad(leaves - 1)}`;

  return (
    <section id="activities" aria-labelledby="activities-title" className="relative scroll-mt-20 overflow-clip bg-paper py-24 text-ink sm:py-32 lg:py-40">
      <Topo tone="light" />
      {/* soft colour wash behind the book */}
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 h-[60%] w-[70%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(82,119,165,.16),transparent)] blur-2xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        <SectionHeading id="activities-title" index="05" label="Social activities" title="Moments beyond code" />

        <div className="mx-auto max-w-[1080px]" style={{ perspective: 2400 }}>
          <motion.div
            role="group"
            aria-roledescription="photo book"
            aria-label={`Social activities photo book, ${status}. Use the arrow keys to turn pages.`}
            tabIndex={0}
            data-cursor={current === 0 ? "Open" : "Flip"}
            className="group/book relative mx-auto aspect-[3/2] w-full cursor-pointer touch-pan-y rounded-2xl outline-none select-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-8 focus-visible:ring-offset-paper"
            style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
            animate={{ x: shift }}
            transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.645, 0.045, 0.355, 1] }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); next(); }
              if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
            }}
            onPointerMove={(e) => {
              if (reduce || e.pointerType !== "mouse") return;
              const b = e.currentTarget.getBoundingClientRect();
              ty.set(((e.clientX - b.left) / b.width - 0.5) * 10);
              tx.set(-((e.clientY - b.top) / b.height - 0.5) * 6);
            }}
            onPointerLeave={() => { tx.set(0); ty.set(0); }}
            onPointerDown={(e) => { swipe.current = e.clientX; }}
            onPointerUp={(e) => {
              const start = swipe.current; swipe.current = null;
              if (start == null) return;
              const dx = e.clientX - start;
              if (Math.abs(dx) > 40) { if (dx < 0) next(); else prev(); return; }
              const b = e.currentTarget.getBoundingClientRect(); // tap right half → forward, left half → back
              if (e.clientX >= b.left + b.width / 2) next(); else prev();
            }}
          >
            {/* floating shadow */}
            <span aria-hidden="true" className="absolute inset-x-[8%] -bottom-[6%] h-[12%] rounded-[50%] bg-ink/35 blur-3xl" style={{ transform: "translateZ(-40px)" }} />
            {/* page blocks: layered edges give each side real thickness */}
            {current > 0 && (
              <span aria-hidden="true" className="absolute inset-y-0 right-1/2 -left-[0.8%] rounded-l-2xl bg-[repeating-linear-gradient(0deg,#ffffff_0_2px,#e7e9ee_2px_3px)] shadow-[0_30px_50px_-25px_rgba(17,24,39,.55)]" style={{ transform: "translateZ(-3px) translateY(4px)" }} />
            )}
            {current < leaves && (
              <span aria-hidden="true" className="absolute inset-y-0 left-1/2 -right-[0.8%] rounded-r-2xl bg-[repeating-linear-gradient(0deg,#ffffff_0_2px,#e7e9ee_2px_3px)] shadow-[0_30px_50px_-25px_rgba(17,24,39,.55)]" style={{ transform: "translateZ(-3px) translateY(4px)" }} />
            )}

            {Array.from({ length: leaves }, (_, i) => (
              <Leaf
                key={i}
                index={i}
                count={leaves}
                flipped={i < current}
                front={<Face page={pages[i * 2]} side="front" photos={photos} profile={profile} onZoom={setZoom} onJump={jump} />}
                back={<Face page={pages[i * 2 + 1]} side="back" photos={photos} profile={profile} onZoom={setZoom} onJump={jump} />}
              />
            ))}

            {/* page-curl hint on the right edge */}
            {current < leaves && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 z-[600] h-0 w-0 rounded-tl-lg bg-[linear-gradient(135deg,#e7e9ee_45%,rgba(17,24,39,.18)_50%,transparent_55%)] shadow-[-4px_-4px_10px_-4px_rgba(17,24,39,.25)] transition-all duration-500 group-hover/book:h-10 group-hover/book:w-10 sm:group-hover/book:h-14 sm:group-hover/book:w-14"
                style={{ transform: "translateZ(60px)" }}
              />
            )}
          </motion.div>
        </div>

        {/* controls: prev / scrubber / next */}
        <div className="mx-auto mt-14 flex max-w-xl items-center gap-3 sm:mt-16 sm:gap-4">
          <button type="button" onClick={prev} disabled={current === 0} aria-label="Previous page" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_8px_20px_-10px_rgba(17,24,39,.4)] ring-1 ring-ink/10 transition hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35">←</button>
          <div className="min-w-0 flex-1">
            <div className="flex gap-1" role="group" aria-label="Jump to spread">
              {Array.from({ length: leaves + 1 }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={i === 0 ? "Cover" : i === leaves ? "Back cover" : `Spread ${i}`}
                  aria-current={i === current ? "true" : undefined}
                  className="group/seg h-6 flex-1 py-2.5"
                >
                  <span className={cn("block h-1 rounded-full transition-all duration-500", i <= current ? "bg-ink" : "bg-ink/15 group-hover/seg:bg-ink/35", i === current && "h-1.5")} />
                </button>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs font-semibold tabular-nums">
              <span className="text-dim">Vol. 01</span>
              <span className="text-ink" aria-live="polite">{status}</span>
            </div>
          </div>
          <button type="button" onClick={next} disabled={current === leaves} aria-label="Next page" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white shadow-[0_8px_20px_-10px_rgba(17,24,39,.6)] transition hover:bg-brand disabled:pointer-events-none disabled:opacity-35">→</button>
        </div>
        <p className="mt-5 text-center text-xs text-dim">
          {current === 0 ? "Tap the cover to open" : "Tap or swipe the pages · ← → keys"}
        </p>
      </div>
      <Lightbox zoom={zoom} onClose={() => setZoom(null)} />
    </section>
  );
}
