import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AdminShell } from "@/components/admin/shell";
import { getCurrentAdmin } from "@/lib/api/server";

export const metadata: Metadata = { title: "Admin · Portfolio", robots: { index: false } };

/** Server-side gate: every dashboard page requires a valid session (verified by FastAPI). */
async function AuthGate({ children }: { children: React.ReactNode }) {
  const cookieHeader = (await cookies()).toString();
  const admin = await getCurrentAdmin(cookieHeader);
  if (!admin) redirect("/admin/login");
  return <AdminShell username={admin.username}>{children}</AdminShell>;
}

export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-soft">Checking session…</div>}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
