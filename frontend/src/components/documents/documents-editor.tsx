"use client";

/*
 * Admin-only editor for the downloadable documents. What is saved here is exactly what visitors
 * get when they press "Download CV" on the public site (they can only choose which documents).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { api, ApiError } from "@/lib/api/client";
import type { Portfolio } from "@/lib/api/types";
import { buildDrafts, EMPTY, toSaved, type CertItem, type CoverLetterData, type CvData, type CvSection, type Drafts, type SavedDocuments } from "@/lib/documents/model";
import { cn } from "@/lib/utils";

import { buildPdf, KIND_LABEL, type Kind } from "./export";
import { CertList, Field, LevelList, ObjectList, StringList, TextList } from "./fields";

export function DocumentsEditor() {
  const [data, setData] = useState<Portfolio | null>(null);
  const [drafts, setDrafts] = useState<Drafts | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Kind>("cv");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api<Portfolio>("/public/portfolio"), api<SavedDocuments>("/public/documents")])
      .then(([p, saved]) => {
        if (!alive) return;
        setData(p);
        setDrafts(buildDrafts(p, saved, location.origin));
        setSavedAt(saved.updated_at);
      })
      .catch((e) => alive && setLoadError(e instanceof ApiError ? e.message : "Could not load the portfolio."));
    return () => { alive = false; };
  }, []);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", h);
    return () => removeEventListener("beforeunload", h);
  }, [dirty]);

  const update = (fn: (d: Drafts) => Drafts) => { setDrafts((d) => d && fn(d)); setDirty(true); setMsg(null); };
  const setCv = <K extends keyof CvData>(k: K, v: CvData[K]) => update((d) => ({ ...d, cv: { ...d.cv, [k]: v } }));
  const setLetter = <K extends keyof CoverLetterData>(k: K, v: CoverLetterData[K]) => update((d) => ({ ...d, letter: { ...d.letter, [k]: v } }));
  const setCerts = (certs: CertItem[]) => update((d) => ({ ...d, certs }));

  async function save() {
    if (!drafts) return;
    if (!drafts.cv.name.trim()) { setMsg({ ok: false, text: "The CV needs a name." }); setTab("cv"); return; }
    setBusy("Saving…");
    try {
      const r = await api<SavedDocuments>("/admin/documents", { method: "PUT", json: toSaved(drafts) });
      setSavedAt(r.updated_at); setDirty(false);
      setMsg({ ok: true, text: "Saved. Visitors now download this version." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? `Could not save: ${e.message}` : "Could not save." });
    } finally { setBusy(null); }
  }

  async function showPreview() {
    if (!drafts || !data) return;
    setMsg(null);
    try {
      const blob = await buildPdf(drafts, [tab], data.profile.name, setBusy);
      setPreview(URL.createObjectURL(blob));
      requestAnimationFrame(() => frame.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      console.error(e);
      setMsg({ ok: false, text: "The preview could not be generated." });
    } finally { setBusy(null); }
  }

  function reset() {
    if (!data || !confirm(`Replace the ${KIND_LABEL[tab]} fields with your current portfolio content? (Nothing is saved until you press Save.)`)) return;
    const fresh = buildDrafts(data, null, location.origin);
    update((d) => (tab === "cv" ? { ...d, cv: fresh.cv } : tab === "letter" ? { ...d, letter: fresh.letter } : { ...d, certs: fresh.certs }));
  }

  if (loadError) return <p className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">{loadError}</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">CV &amp; documents</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Choose what the CV, cover letter and certificates PDFs show. Visitors can only pick which documents to download; they can&apos;t change the content.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {dirty ? "Unsaved changes" : savedAt ? `Last saved ${new Date(savedAt).toLocaleString()}` : "Not saved yet — visitors get your portfolio content"}
        </p>
      </div>

      <div className="overflow-clip rounded-2xl bg-white font-body text-ink [color-scheme:light]">
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-ink/10 bg-paper px-4 py-3 sm:px-6">
          <div role="tablist" aria-label="Document" className="flex gap-1 rounded-full bg-ink/5 p-1">
            {(["cv", "letter", "certs"] as Kind[]).map((k) => (
              <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => { setTab(k); setPreview(null); }}
                className={cn("rounded-full px-4 py-1.5 text-sm font-semibold transition", tab === k ? "bg-white text-ink shadow-sm" : "text-dim hover:text-ink")}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-sm" aria-live="polite">
              {busy ? <span className="text-dim">{busy}</span> : msg && <span className={msg.ok ? "text-emerald-700" : "text-red-700"}>{msg.text}</span>}
            </span>
            <button type="button" onClick={reset} disabled={!drafts || !!busy} className="rounded-full px-3 py-2 text-sm font-semibold text-dim hover:bg-ink/5 hover:text-ink disabled:opacity-40">Reset from portfolio</button>
            <button type="button" onClick={showPreview} disabled={!drafts || !!busy} className="rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold hover:bg-ink hover:text-white disabled:opacity-40">Preview {KIND_LABEL[tab]}</button>
            <button type="button" onClick={save} disabled={!drafts || !!busy || !dirty} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-brand disabled:opacity-40">Save for visitors</button>
          </div>
        </div>

        <div className="px-4 py-6 sm:px-6">
          {!drafts ? (
            <p className="py-16 text-center text-sm text-dim">Loading…</p>
          ) : tab === "cv" ? (
            <CvEditor d={drafts.cv} set={setCv} />
          ) : tab === "letter" ? (
            <LetterEditor d={drafts.letter} set={setLetter} />
          ) : (
            <CertList items={drafts.certs} onChange={setCerts} />
          )}
        </div>

        {preview && (
          <div ref={frame} className="border-t border-ink/10 bg-paper p-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Preview (unsaved edits included)</p>
              <button type="button" onClick={() => setPreview(null)} className="text-sm font-semibold text-dim hover:text-ink">Close preview</button>
            </div>
            <iframe title="PDF preview" src={preview} className="h-[80vh] w-full rounded-xl border border-ink/10 bg-mist" />
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ sections

function Section({ title, hint, children, visible, onVisible }: { title: string; hint?: string; children: ReactNode; visible?: boolean; onVisible?: (v: boolean) => void }) {
  const off = visible === false;
  return (
    <section className="border-b border-ink/10 py-6 first:pt-0 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-ink">{title}</h3>
          {hint && <p className="mt-0.5 text-sm text-dim">{hint}</p>}
        </div>
        {onVisible && (
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium text-ink">
            <span className={off ? "text-dim" : undefined}>{off ? "Hidden" : "Shown"} in CV</span>
            <input type="checkbox" role="switch" checked={!off} onChange={(e) => onVisible(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className={cn("relative h-6 w-11 rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2", off ? "bg-ink/20" : "bg-brand")}>
              <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", !off && "translate-x-5")} />
            </span>
          </label>
        )}
      </div>
      <div className={cn("mt-4 grid gap-4 transition-opacity sm:grid-cols-2", off && "opacity-45")}>{children}</div>
    </section>
  );
}

function CvEditor({ d, set }: { d: CvData; set: <K extends keyof CvData>(k: K, v: CvData[K]) => void }) {
  const vis = (k: CvSection) => ({
    visible: !d.hidden.includes(k),
    onVisible: (v: boolean) => set("hidden", v ? d.hidden.filter((x) => x !== k) : [...d.hidden, k]),
  });
  return (
    <div>
      <Section title="Header" hint="Name and title in the blue banner. The photo is your profile photo (change it under Profile).">
        <Field label="Name" value={d.name} onChange={(v) => set("name", v)} required />
        <Field label="Role / title" value={d.role} onChange={(v) => set("role", v)} />
      </Section>
      <Section title="About me" {...vis("about")}>
        <Field label="About me" value={d.about} onChange={(v) => set("about", v)} textarea rows={4} className="sm:col-span-2" />
      </Section>
      <Section title="Contact" hint="Empty fields are left out." {...vis("contact")}>
        <Field label="Phone" value={d.phone} onChange={(v) => set("phone", v)} type="tel" />
        <Field label="Email" value={d.email} onChange={(v) => set("email", v)} type="email" />
        <Field label="Location / address" value={d.location} onChange={(v) => set("location", v)} />
        <Field label="Website" value={d.website} onChange={(v) => set("website", v)} />
      </Section>
      <Section title="Language" {...vis("languages")}>
        <LevelList label="Languages & proficiency" items={d.languages} onChange={(v) => set("languages", v)} namePlaceholder="e.g. English" className="sm:col-span-2" />
      </Section>
      <Section title="Expertise" {...vis("expertise")}>
        <StringList label="Expertise" items={d.expertise} onChange={(v) => set("expertise", v)} placeholder="Add expertise and press Enter" className="sm:col-span-2" />
      </Section>
      <Section title="Interests" {...vis("interests")}>
        <StringList label="Interests" items={d.interests} onChange={(v) => set("interests", v)} placeholder="Add an interest and press Enter" className="sm:col-span-2" />
      </Section>
      <Section title="Experience" {...vis("experience")}>
        <ObjectList
          className="sm:col-span-2"
          items={d.experience}
          onChange={(v) => set("experience", v)}
          make={EMPTY.experience}
          noun="experience"
          summary={(e) => [e.organization || e.role || "New entry", [e.start, e.end].filter(Boolean).join(" – ")]}
          fields={[
            { key: "organization", label: "Organization / project" },
            { key: "role", label: "Role" },
            { key: "location", label: "Location" },
            { key: "start", label: "Start", half: true },
            { key: "end", label: "End", half: true },
            { key: "description", label: "Description (one line per bullet)", textarea: true },
          ]}
        />
      </Section>
      <Section title="Education" {...vis("education")}>
        <ObjectList
          className="sm:col-span-2"
          items={d.education}
          onChange={(v) => set("education", v)}
          make={EMPTY.education}
          noun="education"
          summary={(e) => [e.institution || e.degree || "New entry", [e.start, e.end].filter(Boolean).join(" – ")]}
          fields={[
            { key: "institution", label: "Institution" },
            { key: "degree", label: "Degree / level" },
            { key: "start", label: "Start", half: true },
            { key: "end", label: "End", half: true },
            { key: "details", label: "Details", textarea: true },
          ]}
        />
      </Section>
      <Section title="Skills summary" hint="Shown as progress bars." {...vis("skills")}>
        <LevelList label="Skills" items={d.skills} onChange={(v) => set("skills", v)} namePlaceholder="e.g. React" className="sm:col-span-2" />
      </Section>
      <Section title="Reference" {...vis("references")}>
        <ObjectList
          className="sm:col-span-2"
          items={d.references}
          onChange={(v) => set("references", v)}
          make={EMPTY.reference}
          noun="reference"
          max={4}
          summary={(r) => [r.name || "New reference", r.company]}
          fields={[
            { key: "name", label: "Name" },
            { key: "title", label: "Title" },
            { key: "company", label: "Company" },
            { key: "phone", label: "Phone", half: true },
            { key: "email", label: "Email", half: true },
          ]}
        />
      </Section>
    </div>
  );
}

function LetterEditor({ d, set }: { d: CoverLetterData; set: <K extends keyof CoverLetterData>(k: K, v: CoverLetterData[K]) => void }) {
  return (
    <div>
      <Section title="Sender header">
        <Field label="Your name" value={d.sender_name} onChange={(v) => set("sender_name", v)} required />
        <Field label="Your role" value={d.sender_role} onChange={(v) => set("sender_role", v)} />
        <Field label="Phone" value={d.phone} onChange={(v) => set("phone", v)} type="tel" />
        <Field label="Email" value={d.email} onChange={(v) => set("email", v)} type="email" />
        <Field label="Address" value={d.address} onChange={(v) => set("address", v)} />
        <Field label="Website" value={d.website} onChange={(v) => set("website", v)} />
      </Section>
      <Section title="Recipient">
        <Field label="Date" value={d.date} onChange={(v) => set("date", v)} placeholder="Leave empty to use the download date" />
        <Field label="Recipient name" value={d.recipient_name} onChange={(v) => set("recipient_name", v)} />
        <Field label="Recipient title" value={d.recipient_title} onChange={(v) => set("recipient_title", v)} />
        <Field label="Company" value={d.recipient_company} onChange={(v) => set("recipient_company", v)} />
        <Field label="Company address" value={d.recipient_address} onChange={(v) => set("recipient_address", v)} textarea rows={2} className="sm:col-span-2" />
      </Section>
      <Section title="Letter">
        <Field label="Salutation" value={d.salutation} onChange={(v) => set("salutation", v)} className="sm:col-span-2" />
        <TextList label="Body paragraphs" items={d.paragraphs} onChange={(v) => set("paragraphs", v)} className="sm:col-span-2" />
        <Field label="Sign-off" value={d.closing} onChange={(v) => set("closing", v)} />
        <Field label="Signature name" value={d.signature_name} onChange={(v) => set("signature_name", v)} />
      </Section>
    </div>
  );
}
