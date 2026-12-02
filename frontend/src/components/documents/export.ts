"use client";

/* Turns document drafts into an A4 PDF blob (shared by the visitor modal and the admin editor). */
import { today, type Drafts } from "@/lib/documents/model";

import { circleAvatar, flatImage } from "./images";
import type { PdfPart } from "./pdf";

export type Kind = "cv" | "letter" | "certs";
export const KIND_LABEL: Record<Kind, string> = { cv: "CV", letter: "Cover letter", certs: "Certificates" };
export const KIND_FILE: Record<Kind, string> = { cv: "CV", letter: "Cover-Letter", certs: "Certificates" };

const cache = new Map<string, Promise<unknown>>();
function cached<T>(key: string, make: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as Promise<T>;
}

export async function buildPdf(drafts: Drafts, kinds: Kind[], owner: string, onStep?: (s: string) => void): Promise<Blob> {
  const mod = await import("./pdf");
  onStep?.("Preparing images…");
  const parts: PdfPart[] = [];
  for (const k of kinds) {
    if (k === "cv") {
      const url = drafts.cv.avatar_url;
      parts.push({ kind: "cv", data: drafts.cv, avatar: url ? await cached(`a:${url}`, () => circleAvatar(url)) : null });
    } else if (k === "letter") {
      parts.push({ kind: "letter", data: { ...drafts.letter, date: drafts.letter.date.trim() || today() } });
    } else {
      const items = await Promise.all(
        drafts.certs.filter((c) => c.include).map(async (c) => ({ ...c, img: await cached(`i:${c.image_url}`, () => flatImage(c.image_url)) })),
      );
      parts.push({ kind: "certs", items, owner });
    }
  }
  onStep?.("Rendering A4 PDF…");
  const title = kinds.length === 1 ? `${owner} — ${KIND_LABEL[kinds[0]]}` : `${owner} — Documents`;
  return mod.renderPdf(parts, title, owner);
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
