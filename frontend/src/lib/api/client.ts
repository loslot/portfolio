"use client";

/** Browser-side REST client. Requests go to the same origin and are proxied to FastAPI. */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Detail = string | { loc?: (string | number)[]; msg?: string }[];

function parseDetail(detail: Detail | undefined, status: number): ApiError {
  if (typeof detail === "string") return new ApiError(status, detail);
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    for (const e of detail) {
      const loc = (e.loc ?? []).filter((p) => p !== "body");
      const key = loc.join(".") || "form";
      fields[key] = (e.msg ?? "Invalid value").replace(/^Value error, /, "");
    }
    const first = Object.entries(fields)[0];
    return new ApiError(status, first ? `${first[0]}: ${first[1]}` : "Validation failed", fields);
  }
  return new ApiError(status, `Request failed (${status})`);
}

let onUnauthorized: (() => void) | null = null;
/** The admin shell registers a handler that sends the user back to the login page. */
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      credentials: "same-origin",
      ...rest,
      headers: {
        "X-Requested-With": "XMLHttpRequest",
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, "Network error — is the API running?");
  }
  if (res.status === 401 && !path.startsWith("/auth/")) onUnauthorized?.();
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw parseDetail(body.detail, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function uploadFile(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  return api("/admin/uploads", { method: "POST", body: form });
}
