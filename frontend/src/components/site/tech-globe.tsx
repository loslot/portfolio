"use client";

/*
 * 3D "neural globe": the technologies are nodes on a rotating sphere, wired to their nearest
 * neighbours, with data pulses flowing along the links — the stack as a connected network.
 * Inspired by Magic UI's Icon Cloud; drawn on a 2D canvas with a perspective projection, so it
 * needs no 3D library. Drag to spin, hover a node to light up its connections.
 */
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";

import type { Technology } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Node = { x: number; y: number; z: number; tech?: Technology; img?: HTMLImageElement; ready?: boolean };
type Pulse = { a: number; b: number; t: number; speed: number };

const FILLER = 46; // small "neurons" between the technologies

function fibonacciSphere(n: number) {
  const pts: [number, number, number][] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  return pts;
}

export function TechGlobe({ techs, className }: { techs: Technology[]; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // Rebuild the network only when the set of technologies really changes.
  const key = techs.map((t) => `${t.id}:${t.logo_url}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stable = useMemo(() => techs, [key]);

  useEffect(() => {
    const techs = stable;
    const wrap = wrapRef.current!, cv = canvasRef.current!, label = labelRef.current!;
    const cx = cv.getContext("2d")!;

    // --- build the network -------------------------------------------------------------
    const total = techs.length + FILLER;
    const sphere = fibonacciSphere(total);
    // spread technologies evenly through the sphere, fillers in between
    const step = total / Math.max(1, techs.length);
    const techAt = new Map<number, Technology>();
    techs.forEach((t, i) => techAt.set(Math.min(total - 1, Math.round(i * step + step / 2)), t));
    const nodes: Node[] = sphere.map(([x, y, z], i) => {
      const tech = techAt.get(i);
      const n: Node = { x, y, z, tech };
      if (tech?.logo_url) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => { n.ready = true; };
        img.src = tech.logo_url;
        n.img = img;
      }
      return n;
    });
    const edgeSet = new Set<string>();
    const edges: [number, number][] = [];
    nodes.forEach((a, i) => {
      nodes
        .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
        .filter((o) => o.j !== i)
        .sort((p, q) => p.d - q.d)
        .slice(0, 3)
        .forEach(({ j }) => {
          const k = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (!edgeSet.has(k)) { edgeSet.add(k); edges.push([i, j]); }
        });
    });
    const neighbours = nodes.map(() => [] as number[]);
    edges.forEach(([a, b]) => { neighbours[a].push(b); neighbours[b].push(a); });

    // --- state -------------------------------------------------------------------------
    let W = 0, H = 0, R = 0, raf = 0, visible = true, last = 0;
    let rotX = -0.35, rotY = 0, velX = 0, velY = reduce ? 0 : 0.18;
    let dragging = false, px = 0, py = 0, hover = -1, intro = reduce ? 1 : 0, introStart = 0;
    const mouse = { x: -1e4, y: -1e4 };
    let scrollKick = 0, lastScroll = scrollY;
    const pulses: Pulse[] = [];
    const proj = nodes.map(() => ({ x: 0, y: 0, z: 0, s: 0 }));

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = wrap.clientWidth; H = wrap.clientHeight; R = Math.min(W, H) * 0.38;
      cv.width = W * dpr; cv.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      // intro is time-based so it finishes on schedule even on slow devices
      if (intro < 1) { introStart ||= now; intro = Math.min(1, (now - introStart) / 1600); }
      const grow = 1 - Math.pow(1 - intro, 3);

      // rotation: idle spin + drag inertia + scroll velocity
      if (!dragging) {
        velY += ((reduce ? 0 : 0.18) - velY) * 0.02;
        velX += (0 - velX) * 0.04;
      }
      rotY += (dragging ? 0 : velY) * dt + scrollKick * dt;
      if (!dragging) rotX += velX * dt;
      rotX = Math.max(-1.2, Math.min(1.2, rotX));
      scrollKick *= 0.92;

      const cyR = Math.cos(rotY), syR = Math.sin(rotY), cxR = Math.cos(rotX), sxR = Math.sin(rotX);
      const f = 2.8, rr = R * grow;
      nodes.forEach((n, i) => {
        const x1 = n.x * cyR - n.z * syR, z1 = n.x * syR + n.z * cyR;
        const y2 = n.y * cxR - z1 * sxR, z2 = n.y * sxR + z1 * cxR;
        const s = f / (f - z2);
        proj[i].x = W / 2 + x1 * rr * s; proj[i].y = H / 2 + y2 * rr * s; proj[i].z = z2; proj[i].s = s;
      });

      // hover: nearest technology node to the pointer
      hover = -1;
      if (!dragging) {
        let best = (R * 0.12) ** 2;
        nodes.forEach((n, i) => {
          if (!n.tech || proj[i].z < -0.1) return;
          const d = (proj[i].x - mouse.x) ** 2 + (proj[i].y - mouse.y) ** 2;
          if (d < best) { best = d; hover = i; }
        });
      }
      wrap.style.cursor = dragging ? "grabbing" : hover >= 0 ? "pointer" : "grab";

      cx.clearRect(0, 0, W, H);

      // soft core glow
      const g = cx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, rr * 1.25);
      g.addColorStop(0, "rgba(82,119,165,0.22)"); g.addColorStop(1, "rgba(82,119,165,0)");
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);

      // equator + meridian rings for a sense of volume
      cx.strokeStyle = "rgba(143,176,217,0.10)"; cx.lineWidth = 1;
      cx.beginPath(); cx.ellipse(W / 2, H / 2, rr, rr * Math.abs(sxR) + 0.1, 0, 0, Math.PI * 2); cx.stroke();
      cx.beginPath(); cx.arc(W / 2, H / 2, rr * 1.02, 0, Math.PI * 2); cx.stroke();

      // links
      const lit = hover >= 0 ? new Set([hover, ...neighbours[hover]]) : null;
      edges.forEach(([a, b]) => {
        const depth = (proj[a].z + proj[b].z) / 2;
        const on = lit && lit.has(a) && lit.has(b) && (a === hover || b === hover);
        const alpha = on ? 0.85 : 0.05 + 0.22 * ((depth + 1) / 2);
        cx.strokeStyle = on ? `rgba(201,214,230,${alpha})` : `rgba(143,176,217,${alpha})`;
        cx.lineWidth = on ? 1.4 : 1;
        cx.beginPath(); cx.moveTo(proj[a].x, proj[a].y); cx.lineTo(proj[b].x, proj[b].y); cx.stroke();
      });

      // data pulses flowing along links
      if (!reduce && pulses.length < 26 && Math.random() < 0.35) {
        const [a, b] = edges[(Math.random() * edges.length) | 0];
        pulses.push(Math.random() < 0.5 ? { a, b, t: 0, speed: 0.5 + Math.random() } : { a: b, b: a, t: 0, speed: 0.5 + Math.random() });
      }
      if (hover >= 0 && !reduce && Math.random() < 0.3) {
        const b = neighbours[hover][(Math.random() * neighbours[hover].length) | 0];
        pulses.push({ a: hover, b, t: 0, speed: 1.6 });
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed * dt;
        if (p.t >= 1) {
          // hop onward through the network so signals travel paths, not just single links
          const next = neighbours[p.b].filter((n) => n !== p.a);
          if (next.length && Math.random() < 0.55) { p.a = p.b; p.b = next[(Math.random() * next.length) | 0]; p.t = 0; }
          else { pulses.splice(i, 1); continue; }
        }
        const A = proj[p.a], B = proj[p.b];
        const x = A.x + (B.x - A.x) * p.t, y = A.y + (B.y - A.y) * p.t, z = A.z + (B.z - A.z) * p.t;
        const a = 0.25 + 0.75 * ((z + 1) / 2);
        cx.fillStyle = `rgba(143,176,217,${a * 0.25})`; cx.beginPath(); cx.arc(x, y, 5, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = `rgba(232,237,243,${a})`; cx.beginPath(); cx.arc(x, y, 1.8, 0, Math.PI * 2); cx.fill();
      }

      // nodes, back to front
      const order = nodes.map((_, i) => i).sort((a, b) => proj[a].z - proj[b].z);
      for (const i of order) {
        const n = nodes[i], P = proj[i];
        const depth = (P.z + 1) / 2; // 0 back … 1 front
        if (!n.tech) {
          cx.fillStyle = `rgba(143,176,217,${0.15 + 0.6 * depth})`;
          cx.beginPath(); cx.arc(P.x, P.y, (1 + 1.6 * depth) * P.s, 0, Math.PI * 2); cx.fill();
          continue;
        }
        const size = R * (0.05 + 0.04 * depth) * P.s * (i === hover ? 1.3 : 1) * grow;
        cx.globalAlpha = 0.25 + 0.75 * depth;
        cx.fillStyle = i === hover ? "#F7F7F5" : "rgba(29,41,57,0.95)";
        cx.strokeStyle = i === hover ? "#8FB0D9" : "rgba(143,176,217,0.35)";
        cx.lineWidth = 1;
        cx.beginPath(); cx.arc(P.x, P.y, size, 0, Math.PI * 2); cx.fill(); cx.stroke();
        const icon = size * 1.1;
        if (n.img && n.ready) {
          cx.save();
          if (n.tech.invert_logo && i !== hover) cx.filter = "brightness(0) invert(1)";
          cx.drawImage(n.img, P.x - icon / 2, P.y - icon / 2, icon, icon);
          cx.restore();
        } else {
          cx.fillStyle = i === hover ? "#111827" : "#C9D6E6";
          cx.font = `600 ${Math.round(size * 0.9)}px var(--font-gsans), system-ui, sans-serif`;
          cx.textAlign = "center"; cx.textBaseline = "middle";
          cx.fillText(n.tech.name[0], P.x, P.y + 1);
        }
        cx.globalAlpha = 1;
      }

      // floating label for the hovered technology
      if (hover >= 0) {
        const P = proj[hover];
        label.textContent = nodes[hover].tech!.name;
        label.style.opacity = "1";
        label.style.transform = `translate(${P.x}px, ${P.y - 44 * P.s}px) translate(-50%, -100%)`;
      } else label.style.opacity = "0";

      raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };

    // --- input -------------------------------------------------------------------------
    const local = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const down = (e: PointerEvent) => {
      dragging = true; [px, py] = local(e);
      cv.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const [x, y] = local(e);
      mouse.x = x; mouse.y = y;
      if (!dragging) return;
      velY = (x - px) * 0.25; velX = (y - py) * 0.25;
      rotY += (x - px) * 0.008; rotX += (y - py) * 0.008;
      px = x; py = y;
    };
    const up = () => { dragging = false; };
    const leave = () => { mouse.x = mouse.y = -1e4; };
    const onScroll = () => {
      if (reduce) return;
      const d = scrollY - lastScroll; lastScroll = scrollY;
      scrollKick = Math.max(-2.5, Math.min(2.5, scrollKick + d * 0.004));
    };

    const ro = new ResizeObserver(() => { resize(); wake(); });
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(wrap);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("pointerleave", leave);
    addEventListener("scroll", onScroll, { passive: true });
    resize(); wake();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("pointerleave", leave);
      removeEventListener("scroll", onScroll);
    };
  }, [stable, reduce]);

  return (
    <div ref={wrapRef} className={cn("relative aspect-square w-full touch-pan-y select-none", className)} data-cursor="Drag">
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div
        ref={labelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-ink opacity-0 shadow-lg transition-opacity duration-200"
      />
    </div>
  );
}
