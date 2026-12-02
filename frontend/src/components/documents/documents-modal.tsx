"use client";

/*
 * Visitor download modal. The content of every document is set by the owner in
 * Admin → CV & documents; visitors only choose which package to download (and can preview it).
 */
import { useEffect, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api/client";
import type { Portfolio } from "@/lib/api/types";
import { buildDrafts, type Drafts, type SavedDocuments } from "@/lib/documents/model";
import { cn } from "@/lib/utils";

import { buildPdf, KIND_FILE, KIND_LABEL, saveBlob, type Kind } from "./export";

type Choice = "cv" | "cv-letter" | "all";
const CHOICE_KINDS: Record<Choice, Kind[]> = { cv: ["cv"], "cv-letter": ["cv", "letter"], all: ["cv", "letter", "certs"] };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function DocumentsModal({ open, onOpenChange, data }: { open: boolean; onOpenChange: (open: boolean) => void; data: Portfolio }) {
  const [drafts, setDrafts] = useState<Drafts | null>(null);
  const [choice, setChoice] = useState<Choice>("cv");
  const [mode, setMode] = useState<"combined" | "separate">("combined");
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const owner = data.profile.name;
  const slug = owner.trim().replace(/\s+/g, "-") || "Portfolio";

  // the owner's saved content (falls back to the portfolio content if none / unreachable)
  useEffect(() => {
    if (!open || drafts) return;
    let alive = true;
    api<SavedDocuments>("/public/documents")
      .catch(() => null)
      .then((saved) => alive && setDrafts(buildDrafts(data, saved, location.origin)));
    return () => { alive = false; };
  }, [open, drafts, data]);

  useEffect(() => {
    if (!open) return;
    api("/auth/me").then(() => setIsAdmin(true), () => setIsAdmin(false));
  }, [open]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const certCount = drafts?.certs.filter((c) => c.include).length ?? 0;
  const kinds = CHOICE_KINDS[choice];

  const options: { id: Choice; title: string; text: string; disabled?: boolean }[] = [
    { id: "cv", title: "CV only", text: "One-page A4 résumé." },
    { id: "cv-letter", title: "CV + Cover letter", text: "Résumé and a one-page cover letter." },
    { id: "all", title: "CV + Cover letter + Certificates", text: certCount ? `Everything, plus ${certCount} certificate page${certCount > 1 ? "s" : ""}.` : "No certificates are available yet.", disabled: drafts !== null && certCount === 0 },
  ];

  async function run(action: "download" | "preview") {
    if (!drafts) return;
    setError(null); setNotice(null);
    const small = !matchMedia("(min-width: 1024px)").matches;
    const win = action === "preview" && small ? window.open("", "_blank") : null; // opened in the click so it isn't blocked
    try {
      if (action === "preview") {
        const url = URL.createObjectURL(await buildPdf(drafts, kinds, owner, setBusy));
        if (win) win.location.href = url; else setPreview(url);
      } else if (mode === "combined" || kinds.length === 1) {
        saveBlob(await buildPdf(drafts, kinds, owner, setBusy), kinds.length === 1 ? `${slug}-${KIND_FILE[kinds[0]]}.pdf` : `${slug}-Documents.pdf`);
        setNotice("Your PDF is downloading.");
      } else {
        for (const k of kinds) {
          saveBlob(await buildPdf(drafts, [k], owner, setBusy), `${slug}-${KIND_FILE[k]}.pdf`);
          await wait(400); // browsers drop back-to-back downloads
        }
        setNotice(`${kinds.length} PDFs are downloading. If only one arrived, allow multiple downloads for this site.`);
      }
    } catch (err) {
      console.error(err);
      win?.close();
      setError("The PDF could not be generated. Please try again; if it keeps failing, reload the page.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <DialogContent className={cn("flex max-h-[92dvh] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden rounded-3xl bg-paper p-0 font-body text-ink ring-ink/10 [color-scheme:light] [&_[data-slot=dialog-close]]:top-4 [&_[data-slot=dialog-close]]:right-4 [&_[data-slot=dialog-close]]:text-ink", preview ? "h-[92dvh] sm:max-w-5xl" : "sm:max-w-xl")}>
        <div className="border-b border-ink/10 px-5 pt-5 pb-4 sm:px-7">
          <DialogTitle className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{preview ? "Preview" : "Download CV"}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-dim">Choose what to download. Every document is an A4 PDF.</DialogDescription>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-5 py-6 sm:px-7">
          {!drafts ? (
            <p className="py-10 text-center text-sm text-dim" aria-busy="true">Loading…</p>
          ) : preview ? (
            <iframe title="PDF preview" src={preview} className="h-full min-h-[60dvh] w-full rounded-xl border border-ink/10 bg-mist" />
          ) : (
            <>
              <fieldset>
                <legend className="sr-only">Documents</legend>
                <div className="space-y-2.5">
                  {options.map((o) => (
                    <label key={o.id} className={cn("flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40", choice === o.id ? "border-brand bg-brand/[0.05]" : "border-ink/10 hover:border-ink/25", o.disabled && "pointer-events-none opacity-45")}>
                      <input type="radio" name="doc-choice" value={o.id} checked={choice === o.id} disabled={o.disabled} onChange={() => setChoice(o.id)} className="peer sr-only" />
                      <span aria-hidden="true" className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition", choice === o.id ? "border-brand" : "border-ink/25")}>
                        {choice === o.id && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">{o.title}</span>
                        <span className="block text-sm text-dim">{o.text}</span>
                      </span>
                      <span aria-hidden="true" className="flex shrink-0 -space-x-3">
                        {CHOICE_KINDS[o.id].map((k, i) => <Sheet key={k} kind={k} z={3 - i} />)}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {kinds.length > 1 && (
                <fieldset className="mt-6">
                  <legend className="text-sm font-semibold text-ink">File output</legend>
                  <div className="mt-2 inline-flex rounded-full bg-ink/5 p-1">
                    {([["combined", "One PDF"], ["separate", "Separate PDFs"]] as const).map(([v, t]) => (
                      <label key={v} className={cn("cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/40", mode === v ? "bg-white text-ink shadow-sm" : "text-dim hover:text-ink")}>
                        <input type="radio" name="pdf-mode" value={v} checked={mode === v} onChange={() => setMode(v)} className="sr-only" />
                        {t}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {data.profile.cv_url && (
                <p className="mt-6 text-sm text-dim">
                  Prefer the original file? <a href={data.profile.cv_url} download={data.profile.cv_filename ?? true} className="font-semibold text-brand underline-offset-4 hover:underline">Download the uploaded CV</a>
                </p>
              )}
              {isAdmin && (
                <p className="mt-6 rounded-xl bg-mist/60 px-4 py-3 text-sm text-ink">
                  You&apos;re signed in as the owner. <a href="/admin/documents" className="font-semibold text-brand underline-offset-4 hover:underline">Edit what visitors download →</a>
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-ink/10 bg-paper px-5 py-4 sm:flex-row sm:items-center sm:px-7">
          <div className="min-h-5 flex-1 text-sm" aria-live="polite">
            {busy ? <span className="inline-flex items-center gap-2 text-dim"><span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-ink/15 border-t-brand" />{busy}</span>
              : error ? <span role="alert" className="text-red-700">{error}</span>
              : notice ? <span className="text-emerald-700">{notice}</span>
              : <span className="text-dim">{kinds.map((k) => KIND_LABEL[k]).join(" + ")} · A4</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {preview ? (
              <Btn variant="outline" onClick={() => setPreview(null)} disabled={!!busy}>Back</Btn>
            ) : (
              <Btn variant="outline" onClick={() => run("preview")} disabled={!!busy || !drafts}>Preview</Btn>
            )}
            <Btn onClick={() => run("download")} disabled={!!busy || !drafts}>
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 20h16" /></svg>
              {mode === "separate" && kinds.length > 1 ? `Download ${kinds.length} PDFs` : "Download PDF"}
            </Btn>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Btn({ children, variant = "solid", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "solid" | "outline" }) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-45",
        variant === "solid" ? "bg-ink text-white hover:bg-brand" : "border border-ink/20 text-ink hover:bg-ink hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

/** Tiny page thumbnails illustrating each option. */
function Sheet({ kind, z }: { kind: Kind; z: number }) {
  return (
    <span style={{ zIndex: z }} className="relative block h-12 w-[34px] overflow-hidden rounded-[3px] bg-white shadow-[0_2px_8px_rgba(17,24,39,.18)] ring-1 ring-ink/10">
      {kind === "cv" ? (
        <><span className="absolute inset-y-0 left-0 w-[35%] bg-[#24282F]" /><span className="absolute top-[14%] right-0 left-[25%] h-[18%] bg-[#1F4BA5]" /><span className="absolute top-[8%] left-[8%] h-3 w-3 rounded-full border border-white bg-mist" /></>
      ) : kind === "letter" ? (
        <><span className="absolute -top-1.5 -right-1.5 h-4 w-4 rotate-45 bg-[#1F4BA5]" /><span className="absolute -bottom-1.5 -left-1.5 h-4 w-4 rotate-45 bg-[#1F4BA5]" /><span className="absolute top-[14%] left-[14%] h-[5%] w-[40%] bg-[#1F4BA5]" /><span className="absolute top-[35%] right-[14%] left-[14%] h-px bg-ink/30" /><span className="absolute top-[45%] right-[14%] left-[14%] h-px bg-ink/20" /><span className="absolute top-[55%] right-[24%] left-[14%] h-px bg-ink/20" /></>
      ) : (
        <><span className="absolute inset-x-0 top-0 h-[5%] bg-[#1F4BA5]" /><span className="absolute top-[14%] left-[14%] h-[5%] w-[55%] bg-ink/70" /><span className="absolute top-[30%] right-[12%] left-[12%] h-[38%] rounded-[2px] bg-mist" /></>
      )}
    </span>
  );
}
