import "server-only";

import { backendUrl } from "./server";

// Hop-by-hop / recomputed headers that must not be forwarded.
const DROP_REQUEST = new Set(["host", "connection", "content-length", "transfer-encoding", "keep-alive", "upgrade"]);
const DROP_RESPONSE = new Set(["connection", "content-encoding", "content-length", "transfer-encoding", "keep-alive"]);

/**
 * Forwards a browser request to the FastAPI tier. The browser only ever talks to this
 * origin, so the backend URL, database and secrets stay private and cookies are first-party.
 */
export async function proxy(req: Request, path: string): Promise<Response> {
  const incoming = new URL(req.url);
  const target = `${backendUrl()}${path}${incoming.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!DROP_REQUEST.has(key.toLowerCase())) headers.set(key, value);
  });
  const fwd = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  if (!fwd && realIp) headers.set("x-forwarded-for", realIp);

  const hasBody = !["GET", "HEAD"].includes(req.method);
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return Response.json({ detail: "The API is unavailable. Please try again shortly." }, { status: 502 });
  }

  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!DROP_RESPONSE.has(key.toLowerCase()) && key.toLowerCase() !== "set-cookie") out.set(key, value);
  });
  for (const cookie of upstream.headers.getSetCookie()) out.append("set-cookie", cookie);

  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
}
