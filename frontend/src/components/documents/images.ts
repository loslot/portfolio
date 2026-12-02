/*
 * Images for the PDF are pre-rendered to data URLs through a canvas. That makes every format the
 * browser can decode (WebP, AVIF, SVG…) usable by the PDF renderer, which only reads PNG/JPEG,
 * and avoids any CORS issue at render time. Only same-origin images are fetched (the site's own
 * /uploads proxy and static files), so the canvas is never tainted.
 */

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image ${src}`));
    img.src = src;
  });
}

function sameOrigin(src: string) {
  try {
    return new URL(src, location.href).origin === location.origin;
  } catch {
    return false;
  }
}

/** Square, circle-cropped PNG (transparent corners) for the CV avatar. */
export async function circleAvatar(src: string, size = 600): Promise<string | null> {
  if (!src || !sameOrigin(src)) return null;
  try {
    const img = await load(src);
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    // cover-fit, biased slightly to the top (faces)
    const s = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (size - w) / 2, Math.min(0, (size - h) * 0.25), w, h);
    return c.toDataURL("image/png");
  } catch {
    return null;
  }
}

/** JPEG data URL (max edge `max` px) plus its aspect ratio, for certificate pages. */
export async function flatImage(src: string | null, max = 2000): Promise<{ src: string; ratio: number } | null> {
  if (!src || !sameOrigin(src)) return null;
  try {
    const img = await load(src);
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff"; // transparent PNGs become white, not black, in JPEG
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { src: c.toDataURL("image/jpeg", 0.9), ratio: c.width / c.height };
  } catch {
    return null;
  }
}
