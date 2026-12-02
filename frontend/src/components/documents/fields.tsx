"use client";

/* Small, light-themed form controls for the documents editor. */
import { useId, useState } from "react";

import type { CertItem, LevelItem } from "@/lib/documents/model";
import { cn } from "@/lib/utils";

const INPUT = "w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-dim/70 transition outline-none focus:border-brand focus:ring-3 focus:ring-brand/15";
const LABEL = "mb-1.5 block text-xs font-semibold tracking-wide text-ink/75";
const ICON_BTN = "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-dim transition hover:bg-ink/5 hover:text-ink disabled:pointer-events-none disabled:opacity-30";
const ADD_BTN = "inline-flex items-center gap-1.5 rounded-full border border-dashed border-ink/25 px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand";

function move<T>(arr: T[], from: number, to: number) {
  const next = arr.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

const X = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;
const Up = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>;
const Down = () => <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;

export function Field({ label, value, onChange, textarea, rows = 3, className, required, type = "text", placeholder }: {
  label: string; value: string; onChange: (v: string) => void; textarea?: boolean; rows?: number; className?: string; required?: boolean; type?: string; placeholder?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>{label}{required && <span className="text-red-600"> *</span>}</label>
      {textarea ? (
        <textarea id={id} value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(INPUT, "resize-y leading-relaxed")} />
      ) : (
        <input id={id} type={type} value={value} placeholder={placeholder} required={required} onChange={(e) => onChange(e.target.value)} className={INPUT} />
      )}
    </div>
  );
}

/** Chips with an inline "add" input. */
export function StringList({ label, items, onChange, placeholder, className }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string; className?: string }) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !items.includes(v)) onChange([...items, v]);
    setDraft("");
  };
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>{label}</label>
      <div className="rounded-xl border border-ink/15 bg-white p-2 focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15">
        {items.length > 0 && (
          <ul className="mb-1.5 flex flex-wrap gap-1.5">
            {items.map((it, i) => (
              <li key={`${it}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-mist py-1 pr-1 pl-3 text-sm text-ink">
                {it}
                <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${it}`} className="grid h-5 w-5 place-items-center rounded-full text-dim hover:bg-ink hover:text-white"><X /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input
            id={id}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
            className="min-w-0 flex-1 bg-transparent px-1.5 py-1 text-sm text-ink outline-none placeholder:text-dim/70"
          />
          <button type="button" onClick={add} disabled={!draft.trim()} className="rounded-lg px-3 text-sm font-semibold text-brand hover:bg-brand/10 disabled:opacity-40">Add</button>
        </div>
      </div>
    </div>
  );
}

/** Name + 0–100 level rows (languages, skills). */
export function LevelList({ label, items, onChange, namePlaceholder, className }: { label: string; items: LevelItem[]; onChange: (v: LevelItem[]) => void; namePlaceholder?: string; className?: string }) {
  const set = (i: number, patch: Partial<LevelItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className={className}>
      <p className={LABEL}>{label}</p>
      {items.length === 0 && <p className="mb-2 text-sm text-dim">None yet. Empty sections are left out of the PDF.</p>}
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-xl bg-paper p-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto]">
            <input aria-label={`${label} ${i + 1} name`} value={it.name} placeholder={namePlaceholder} onChange={(e) => set(i, { name: e.target.value })} className={cn(INPUT, "py-2")} />
            <div className="order-3 col-span-2 flex items-center gap-3 sm:order-none sm:col-span-1">
              <input aria-label={`${it.name || label} level`} type="range" min={0} max={100} step={5} value={it.level} onChange={(e) => set(i, { level: Number(e.target.value) })} className="w-full accent-[#5277A5]" />
              <span className="w-10 text-right text-sm font-semibold text-ink tabular-nums">{it.level}%</span>
            </div>
            <div className="flex">
              <button type="button" className={ICON_BTN} disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} aria-label="Move up"><Up /></button>
              <button type="button" className={ICON_BTN} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${it.name || "item"}`}><X /></button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...items, { name: "", level: 70 }])} className={cn(ADD_BTN, "mt-2")}>+ Add</button>
    </div>
  );
}

type FieldSpec<T> = { key: keyof T & string; label: string; textarea?: boolean; half?: boolean };

/** Collapsible cards for structured entries (experience, education, references). */
export function ObjectList<T extends object>({ items, onChange, make, fields, summary, noun, max = 15, className }: {
  items: T[]; onChange: (v: T[]) => void; make: () => T; fields: FieldSpec<T>[]; summary: (t: T) => [string, string?]; noun: string; max?: number; className?: string;
}) {
  const [open, setOpen] = useState<number | null>(items.length === 1 ? 0 : null);
  return (
    <div className={className}>
      {items.length === 0 && <p className="mb-2 text-sm text-dim">No {noun} yet. Empty sections are left out of the PDF.</p>}
      <ul className="space-y-2">
        {items.map((it, i) => {
          const [title, sub] = summary(it);
          const isOpen = open === i;
          return (
            <li key={i} className={cn("rounded-2xl border transition", isOpen ? "border-brand/40 bg-white shadow-[0_10px_30px_-18px_rgba(17,24,39,.35)]" : "border-ink/10 bg-paper")}>
              <div className="flex items-center gap-1 p-2 pl-4">
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="min-w-0 flex-1 py-1 text-left">
                  <span className="block truncate text-sm font-semibold text-ink">{title}</span>
                  {sub && <span className="block truncate text-xs text-dim">{sub}</span>}
                </button>
                <button type="button" className={ICON_BTN} disabled={i === 0} onClick={() => { onChange(move(items, i, i - 1)); setOpen(isOpen ? i - 1 : open); }} aria-label="Move up"><Up /></button>
                <button type="button" className={ICON_BTN} disabled={i === items.length - 1} onClick={() => { onChange(move(items, i, i + 1)); setOpen(isOpen ? i + 1 : open); }} aria-label="Move down"><Down /></button>
                <button type="button" className={ICON_BTN} onClick={() => { onChange(items.filter((_, j) => j !== i)); setOpen(null); }} aria-label={`Remove ${title}`}><X /></button>
              </div>
              {isOpen && (
                <div className="grid gap-3 border-t border-ink/10 p-4 sm:grid-cols-2">
                  {fields.map((f) => (
                    <Field
                      key={f.key}
                      label={f.label}
                      value={String(it[f.key] ?? "")}
                      textarea={f.textarea}
                      rows={4}
                      className={f.half ? undefined : "sm:col-span-2"}
                      onChange={(v) => onChange(items.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))}
                    />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {items.length < max && (
        <button type="button" onClick={() => { onChange([...items, make()]); setOpen(items.length); }} className={cn(ADD_BTN, "mt-3")}>+ Add {noun}</button>
      )}
    </div>
  );
}

/** Ordered paragraphs (cover letter body). */
export function TextList({ label, items, onChange, className }: { label: string; items: string[]; onChange: (v: string[]) => void; className?: string }) {
  return (
    <div className={className}>
      <p className={LABEL}>{label}</p>
      <ol className="space-y-3">
        {items.map((p, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2.5 w-5 shrink-0 text-right text-xs font-semibold text-dim tabular-nums">{i + 1}</span>
            <textarea aria-label={`Paragraph ${i + 1}`} value={p} rows={4} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} className={cn(INPUT, "resize-y leading-relaxed")} />
            <div className="flex flex-col">
              <button type="button" className={ICON_BTN} disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} aria-label={`Move paragraph ${i + 1} up`}><Up /></button>
              <button type="button" className={ICON_BTN} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))} aria-label={`Move paragraph ${i + 1} down`}><Down /></button>
              <button type="button" className={ICON_BTN} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove paragraph ${i + 1}`}><X /></button>
            </div>
          </li>
        ))}
      </ol>
      {items.length < 12 && <button type="button" onClick={() => onChange([...items, ""])} className={cn(ADD_BTN, "mt-3")}>+ Add paragraph</button>}
    </div>
  );
}

/** Pick and edit the certificates / awards that become A4 pages. */
export function CertList({ items, onChange }: { items: CertItem[]; onChange: (v: CertItem[]) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const set = (key: string, patch: Partial<CertItem>) => onChange(items.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  const count = items.filter((c) => c.include).length;

  if (items.length === 0) return <p className="text-sm text-dim">There are no certificates or awards in the portfolio yet.</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-dim"><span className="font-semibold text-ink">{count}</span> of {items.length} selected · one A4 page each, in this order</p>
        <div className="flex gap-1 text-sm">
          <button type="button" onClick={() => onChange(items.map((c) => ({ ...c, include: true })))} className="rounded-full px-3 py-1.5 font-semibold text-brand hover:bg-brand/10">Select all</button>
          <button type="button" onClick={() => onChange(items.map((c) => ({ ...c, include: false })))} className="rounded-full px-3 py-1.5 font-semibold text-dim hover:bg-ink/5">Clear</button>
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((c, i) => {
          const isOpen = open === c.key;
          return (
            <li key={c.key} className={cn("min-w-0 rounded-2xl border-2 transition", c.include ? "border-brand/60 bg-white" : "border-ink/10 bg-paper", isOpen && "sm:col-span-2")}>
              <div className="flex gap-3 p-3">
                <label className="flex min-w-0 flex-1 cursor-pointer gap-3">
                  <input type="checkbox" checked={c.include} onChange={(e) => set(c.key, { include: e.target.checked })} className="mt-1 h-4 w-4 shrink-0 accent-[#5277A5]" />
                  <span className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-mist">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.65rem] font-semibold tracking-wider text-brand uppercase">{c.kind}</span>
                    <span className="block truncate text-sm font-semibold text-ink">{c.title}</span>
                    <span className="block truncate text-xs text-dim">{[c.issuer, c.date].filter(Boolean).join(" · ")}</span>
                  </span>
                </label>
                <div className="flex shrink-0 items-start">
                  <button type="button" className={ICON_BTN} disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} aria-label={`Move ${c.title} up`}><Up /></button>
                  <button type="button" className={ICON_BTN} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))} aria-label={`Move ${c.title} down`}><Down /></button>
                  <button type="button" onClick={() => setOpen(isOpen ? null : c.key)} aria-expanded={isOpen} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-brand hover:bg-brand/10">{isOpen ? "Done" : "Edit"}</button>
                </div>
              </div>
              {isOpen && (
                <div className="grid gap-3 border-t border-ink/10 p-4 sm:grid-cols-2">
                  <Field label="Title" value={c.title} onChange={(v) => set(c.key, { title: v })} className="sm:col-span-2" />
                  <Field label="Issuer" value={c.issuer} onChange={(v) => set(c.key, { issuer: v })} />
                  <Field label="Date" value={c.date} onChange={(v) => set(c.key, { date: v })} />
                  <Field label="Notes" value={c.notes} onChange={(v) => set(c.key, { notes: v })} textarea className="sm:col-span-2" />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
