"use client";

import { ArrowRight, ImageIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import CountUp from "@/components/reactbits/CountUp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError } from "@/lib/api/client";
import type { Stats } from "@/lib/api/types";

import { ADMIN_NAV } from "./nav";

const CARDS: { key: string; href: string }[] = [
  { key: "projects", href: "/admin/projects" },
  { key: "technologies", href: "/admin/technologies" },
  { key: "certificates", href: "/admin/certificates" },
  { key: "awards", href: "/admin/awards" },
  { key: "activities", href: "/admin/activities" },
  { key: "education", href: "/admin/education" },
  { key: "experiences", href: "/admin/experience" },
  { key: "social-links", href: "/admin/social-links" },
];

export function Dashboard() {
  const reduce = useReducedMotion();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<Stats>("/admin/stats")
      .then(setStats)
      .catch((err) => toast.error(err instanceof ApiError ? err.message : "Could not load statistics"));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-cyber text-2xl font-black uppercase">Overview</h2>
        <p className="text-sm text-muted-foreground">Everything on your public portfolio, stored in PostgreSQL.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map((c, i) => {
          const nav = ADMIN_NAV.find((n) => n.href === c.href)!;
          const count = stats?.counts[c.key];
          return (
            <motion.div key={c.key} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Link href={c.href} className="group block">
                <Card className="transition hover:-translate-y-0.5 hover:ring-neon/60">
                  <CardHeader>
                    <CardDescription className="flex items-center gap-2"><nav.icon className="size-4" />{nav.label}</CardDescription>
                    <CardTitle className="font-cyber text-3xl text-neon">
                      {count ? <CountUp to={count.total} duration={1} trigger="load" /> : <Skeleton className="h-9 w-12" />}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{count ? `${count.published} published · ${count.total - count.published} hidden` : " "}</span>
                    <ArrowRight className="size-4 transition group-hover:translate-x-1 group-hover:text-neon" />
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          );
        })}
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2"><ImageIcon className="size-4" />Uploaded files</CardDescription>
            <CardTitle className="font-cyber text-3xl text-neon">
              {stats ? <CountUp to={stats.uploads} duration={1} trigger="load" /> : <Skeleton className="h-9 w-12" />}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Stored on the persistent uploads volume.</CardContent>
        </Card>
      </div>
    </div>
  );
}
