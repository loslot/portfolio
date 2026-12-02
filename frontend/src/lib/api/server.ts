import "server-only";

import { connection } from "next/server";

import type { Admin, Portfolio } from "./types";

/** Internal URL of the FastAPI tier. Only read on the server — never shipped to the browser. */
export function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8000").replace(/\/$/, "");
}

export class BackendUnavailableError extends Error {}

export async function getPortfolio(): Promise<Portfolio> {
  await connection(); // request-time data: never prerendered at build time
  let res: Response;
  try {
    // no-store: admin edits show up on the next page load.
    res = await fetch(`${backendUrl()}/api/public/portfolio`, { cache: "no-store" });
  } catch (err) {
    throw new BackendUnavailableError(`Cannot reach the API at ${backendUrl()}: ${String(err)}`);
  }
  if (!res.ok) throw new BackendUnavailableError(`API responded ${res.status}`);
  return res.json();
}

/** Validates the admin session cookie against the backend. */
export async function getCurrentAdmin(cookieHeader: string): Promise<Admin | null> {
  try {
    const res = await fetch(`${backendUrl()}/api/auth/me`, { headers: { cookie: cookieHeader }, cache: "no-store" });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}
