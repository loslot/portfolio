"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

/*
 * "Web-suit" lens for the hero portrait: inside a circle that follows the pointer, the person in
 * the photo (face, skin and clothes) turns into a red suit with a black web radiating from the
 * middle of the face. The whole-person mask comes from `personMask`; the skin mask below is the
 * instant fallback and also locates the face for the web's centre.
 *
 * Skin is found once, client-side: a YCbCr skin-tone rule on a downscaled copy of the photo,
 * then only the large connected blobs (face, hands) are kept, which drops beige walls and sunlit
 * leaves. The result is a soft alpha mask intersected with the cursor circle, so only skin
 * changes. If the photo can't be read, the whole lens area turns into the suit instead.
 */

type Skin = { url: string; w: number; h: number; cx: number; cy: number; face: number };

/** SVG web centred on (cx, cy): radial spokes joined by rings that sag toward the centre. */
function web(w: number, h: number, cx: number, cy: number, face: number) {
  const spokes = 18, gap = Math.max(4, face * 0.16), reach = Math.hypot(w, h);
  const ang = Array.from({ length: spokes }, (_, i) => (i / spokes) * Math.PI * 2 + 0.12);
  const pt = (a: number, r: number) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  let d = ang.map((a, i) => `M${pt(a, i % 2 ? gap * 1.1 : gap * 0.45)}L${pt(a, reach)}`).join("");
  for (let k = 1, r = gap * 0.8; r < reach; k++, r += gap * (1 + k * 0.08)) {
    d += `M${pt(ang[0], r)}`;
    for (let i = 1; i <= spokes; i++) {
      const a0 = ang[i - 1], a1 = ang[i % spokes] + (i === spokes ? Math.PI * 2 : 0);
      d += `Q${pt((a0 + a1) / 2, r * 0.86)} ${pt(a1, r)}`;
    }
  }
  const sw = Math.max(0.35, face * 0.018).toFixed(2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><path d="${d}" fill="none" stroke="#0b0b0f" stroke-width="${sw}" stroke-linecap="round" stroke-opacity=".9"/></svg>`;
}

/** One 3×3 erosion or dilation pass over a binary w×h mask. */
function morph(src: Uint8Array, w: number, h: number, op: "erode" | "dilate") {
  const out = new Uint8Array(src.length);
  const want = op === "erode" ? 0 : 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let hit = false;
      for (let dy = -1; dy <= 1 && !hit; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && src[yy * w + xx] === want) { hit = true; break; }
        }
      }
      out[y * w + x] = op === "erode" ? +!hit : +hit;
    }
  }
  return out;
}

/** Alpha mask of the skin in `src` plus where the face is, or null if the image can't be read. */
async function skinMask(src: string): Promise<Skin | null> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  try { await img.decode(); } catch { return null; }
  const w = 240, h = Math.round((img.naturalHeight / img.naturalWidth) * w) || 300;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  let px: ImageData;
  try { px = ctx.getImageData(0, 0, w, h); } catch { return null; } // tainted canvas
  const d = px.data, n = w * h;
  const skin = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    const sat = r ? (r - Math.min(g, b)) / r : 0;
    skin[i] = +(y > 45 && y < 230 && cb >= 80 && cb <= 125 && cr >= 140 && cr <= 175 && r > g && g > b && r - b > 35 && sat > 0.18);
  }
  // erode, so thin bridges from the face to same-coloured background get cut
  const opened = morph(morph(skin, w, h, "erode"), w, h, "erode");
  skin.set(opened);
  // label 4-connected blobs and keep those at least 20% the size of the largest
  const label = new Int32Array(n).fill(-1), sizes: number[] = [], stack: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!skin[i] || label[i] >= 0) continue;
    const id = sizes.length;
    let count = 0;
    label[i] = id; stack.push(i);
    while (stack.length) {
      const j = stack.pop()!, x = j % w;
      count++;
      for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) {
        if (k >= 0 && k < n && skin[k] && label[k] < 0) { label[k] = id; stack.push(k); }
      }
    }
    sizes.push(count);
  }
  if (!sizes.length) return null;
  const keep = Math.max(...sizes) * 0.2;
  // the largest blob is the face (+ neck): centre the web a little above its middle, near the nose
  const face = sizes.indexOf(Math.max(...sizes));
  let sx = 0, sy = 0, minY = h, maxY = 0, minX = w, maxX = 0;
  for (let i = 0; i < n; i++) {
    if (label[i] !== face) continue;
    const x = i % w, y = (i / w) | 0;
    sx += x; sy += y;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const fw = maxX - minX, fcx = sx / sizes[face], fcy = sy / sizes[face] - (maxY - minY) * 0.12;
  let kept: Uint8Array = skin.map((v, i) => +(v === 1 && sizes[label[i]] >= keep));
  kept = morph(morph(kept, w, h, "dilate"), w, h, "dilate"); // grow back what erosion took
  for (let i = 0; i < n; i++) {
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0;
    d[i * 4 + 3] = kept[i] ? 255 : 0;
  }
  ctx.putImageData(px, 0, 0);
  // feather the edges and close small holes (eyes, lips) so the suit reads as one surface
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const o = out.getContext("2d")!;
  o.filter = "blur(2px)";
  o.drawImage(c, 0, 0);
  o.drawImage(c, 0, 0);
  return { url: out.toDataURL("image/png"), w, h, cx: Math.round(fcx), cy: Math.round(fcy), face: fw };
}

/**
 * Alpha mask of the whole person (face, hair, skin and clothes) using MediaPipe's on-device
 * selfie segmenter. The runtime (~15 MB, self-hosted under /mediapipe) is only fetched the first
 * time someone touches the portrait, and the resulting mask is cached in localStorage.
 */
async function personMask(src: string): Promise<string | null> {
  const key = `web-suit:v1:${src}`;
  try { const hit = localStorage.getItem(key); if (hit) return hit; } catch { /* storage blocked */ }
  try {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const files = await FilesetResolver.forVisionTasks("/mediapipe");
    const seg = await ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: "/models/selfie_segmenter.tflite", delegate: "CPU" },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
    const img = new Image();
    img.src = src;
    await img.decode();
    const res = seg.segment(img);
    const m = res.confidenceMasks?.[0];
    if (!m) { seg.close(); return null; }
    const conf = m.getAsFloat32Array(), mw = m.width, mh = m.height;
    res.close(); seg.close();
    const c = document.createElement("canvas");
    c.width = mw; c.height = mh;
    const ctx = c.getContext("2d")!;
    const px = ctx.createImageData(mw, mh);
    for (let i = 0; i < conf.length; i++) {
      // sharpen the soft confidence edge a little: 0.35 → 0, 0.65 → 1
      px.data[i * 4 + 3] = Math.max(0, Math.min(255, (conf[i] - 0.35) * 850));
    }
    ctx.putImageData(px, 0, 0);
    // downscale + feather (mask-size: cover keeps it aligned with the object-cover photo)
    const w = 320, h = Math.round((mh / mw) * w);
    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    const o = out.getContext("2d")!;
    o.filter = "blur(1px)";
    o.drawImage(c, 0, 0, w, h);
    const url = out.toDataURL("image/png");
    try { localStorage.setItem(key, url); } catch { /* quota */ }
    return url;
  } catch (err) {
    console.warn("web-suit: person segmentation unavailable, using skin only", err);
    return null;
  }
}

/**
 * Overlay placed over the portrait image (same box, `object-cover`). `hover` is the element that
 * receives the pointer; coordinates are mapped into this overlay's own (possibly scaled) box.
 */
export function WebSkin({ src, hover, box }: { src: string; hover: RefObject<HTMLElement | null>; box: RefObject<HTMLElement | null> }) {
  const [mask, setMask] = useState<Skin | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const wantPerson = useRef(false);
  const x = useMotionValue(-999), y = useMotionValue(-999);
  const radius = useSpring(0, { stiffness: 220, damping: 22 });

  useEffect(() => {
    let alive = true;
    skinMask(src).then((m) => alive && setMask(m));
    return () => { alive = false; };
  }, [src]);

  useEffect(() => {
    const el = hover.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const b = box.current;
      if (!b) return;
      const r = b.getBoundingClientRect();
      x.set(((e.clientX - r.left) / r.width) * b.offsetWidth);
      y.set(((e.clientY - r.top) / r.height) * b.offsetHeight);
    };
    const on = (e: PointerEvent) => {
      move(e);
      radius.set(e.pointerType === "mouse" ? 130 : 110);
      if (!wantPerson.current) { wantPerson.current = true; personMask(src).then((p) => p && setPerson(p)); }
    };
    const off = () => radius.set(0);
    el.addEventListener("pointerenter", on);
    el.addEventListener("pointerdown", on);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", off);
    el.addEventListener("pointercancel", off);
    return () => {
      el.removeEventListener("pointerenter", on);
      el.removeEventListener("pointerdown", on);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", off);
      el.removeEventListener("pointercancel", off);
    };
  }, [hover, box, x, y, radius, src]);

  const lens = useMotionTemplate`radial-gradient(circle ${radius}px at ${x}px ${y}px, #000 55%, transparent 100%)`;
  // whole person once segmentation is ready; skin only until then
  const shape = person ?? mask?.url ?? null;
  const maskImage = useMotionTemplate`${shape ? `url(${shape}), ` : ""}${lens}`;
  const webSvg = useMemo(() => {
    const m = mask ?? { w: 240, h: 300, cx: 120, cy: 110, face: 60 };
    return `url("data:image/svg+xml,${encodeURIComponent(web(m.w, m.h, m.cx, m.cy, m.face))}")`;
  }, [mask]);
  const glow = useMotionTemplate`radial-gradient(circle ${radius}px at ${x}px ${y}px, rgba(239,68,68,.3), transparent 70%)`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <motion.div
        className="absolute inset-0 isolate"
        style={{
          maskImage,
          WebkitMaskImage: maskImage,
          maskSize: shape ? "cover, 100% 100%" : "100% 100%",
          WebkitMaskSize: shape ? "cover, 100% 100%" : "100% 100%",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      >
        {/* the photo, re-tinted to suit red (shading kept so the face still reads) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_contrast(1.35)_brightness(1.05)]" />
        <div className="absolute inset-0 bg-[#d01c25] mix-blend-multiply" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_35%_25%,rgba(255,255,255,.28),transparent_55%)] mix-blend-soft-light" />
        {/* web lines, laid out in the photo's own coordinates so they stay centred on the face */}
        {webSvg && <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: webSvg }} />}
      </motion.div>
      {/* faint red aura around the lens */}
      <motion.div className="absolute inset-0 mix-blend-screen" style={{ background: glow }} />
    </div>
  );
}
