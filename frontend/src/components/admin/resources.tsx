"use client";

import type { ReactNode } from "react";
import type { FieldValues } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";

// ------------------------------------------------------------------ types

export type FieldType = "text" | "textarea" | "number" | "switch" | "tags" | "lines" | "image" | "file" | "links" | "select";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  half?: boolean;
  rows?: number;
  placeholder?: string;
  description?: string;
  accept?: string;
  options?: { label: string; value: string }[];
  optionsFrom?: { resource: string; label: string };
  numeric?: boolean;
}

export interface ResourceConfig {
  resource: string;
  singular: string;
  plural: string;
  description?: string;
  publishable: boolean;
  schema: z.ZodType<FieldValues, FieldValues>;
  defaults: Record<string, unknown>;
  fields: FieldDef[];
  columns: { header: string; className?: string; cell: (row: Record<string, unknown>) => ReactNode }[];
  title: (row: Record<string, unknown>) => string;
  searchText: (row: Record<string, unknown>) => string;
  /** A select field whose options group the table (rows sorted by option order, then display order). */
  groupField?: string;
}

// ------------------------------------------------------------------ validation helpers (mirror the backend)

const LINK_RE = /^(https?:\/\/[^\s<>"']+|mailto:[^\s<>"']+|#[\w-]*|\/(?!\/)[^\s<>"']*)$/i;
const ASSET_RE = /^(https?:\/\/[^\s<>"']+|\/(?!\/)[^\s<>"']*)$/i;

const req = (max: number, label = "This field") => z.string().trim().min(1, `${label} is required`).max(max, `Max ${max} characters`);
const opt = (max: number) => z.string().trim().max(max, `Max ${max} characters`).nullable().optional().transform((v) => v || null);
const link = z.string().trim().min(1, "URL is required").max(500).regex(LINK_RE, "Use an http(s) URL, mailto:, #anchor or /path");
const optLink = z.string().trim().max(500).regex(LINK_RE, "Use an http(s) URL, mailto:, #anchor or /path").or(z.literal("")).nullable().optional().transform((v) => v || null);
const asset = z.string().trim().max(500).regex(ASSET_RE, "Use an uploaded file, a /path or an http(s) URL").or(z.literal("")).nullable().optional().transform((v) => v || null);
const year = z.string().trim().max(20).regex(/^[\w .\-–—/]*$/, "Letters, numbers and - / only").nullable().optional().transform((v) => v || null);
const order = z.number({ error: "Enter a number" }).int().min(-10000).max(10000);
const tags = z.array(z.string().max(60)).max(30);
const lines = z.array(z.string().max(2000)).max(50);
const base = { sort_order: order, published: z.boolean() };

const ORDER_FIELD: FieldDef = { name: "sort_order", label: "Display order", type: "number", half: true, description: "Lower numbers appear first." };
const PUBLISHED_FIELD: FieldDef = { name: "published", label: "Published", type: "switch", half: true, description: "Visible on the public portfolio." };

// ------------------------------------------------------------------ cell helpers

const s = (v: unknown) => (v == null ? "" : String(v));

function Thumb({ src }: { src: unknown }) {
  if (!src) return <div className="h-10 w-14 rounded border border-dashed border-line" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={String(src)} alt="" className="h-10 w-14 rounded border border-line object-cover" loading="lazy" />;
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="line-clamp-2 max-w-md text-muted-foreground">{children}</span>;
}

// ------------------------------------------------------------------ configs

export const RESOURCES: Record<string, ResourceConfig> = {
  projects: {
    resource: "projects",
    singular: "Project",
    plural: "Projects",
    publishable: true,
    schema: z.object({
      name: req(160, "Name"),
      category: req(60, "Category"),
      description: req(4000, "Description"),
      image_url: asset,
      stack: tags,
      links: z.array(z.object({ label: req(40, "Label"), url: link })).max(10),
      ...base,
    }),
    defaults: { name: "", category: "Web", description: "", image_url: null, stack: [], links: [], sort_order: 0, published: true },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, half: true },
      { name: "category", label: "Category", type: "text", required: true, half: true, placeholder: "Web, Desktop, Game…", description: "Used for the filter buttons." },
      { name: "description", label: "Description", type: "textarea", required: true },
      { name: "image_url", label: "Screenshot", type: "image" },
      { name: "stack", label: "Technology tags", type: "tags", placeholder: "Next.js, FastAPI…" },
      { name: "links", label: "Links", type: "links" },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "Image", className: "w-20", cell: (r) => <Thumb src={r.image_url} /> },
      { header: "Name", cell: (r) => <span className="font-medium">{s(r.name)}</span> },
      { header: "Category", cell: (r) => <Badge variant="outline">{s(r.category)}</Badge> },
      { header: "Stack", className: "hidden lg:table-cell", cell: (r) => <Muted>{(r.stack as string[]).join(", ")}</Muted> },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.name),
    searchText: (r) => `${s(r.name)} ${s(r.category)} ${s(r.description)} ${(r.stack as string[]).join(" ")}`,
  },

  technologies: {
    resource: "technologies",
    singular: "Technology",
    plural: "Technologies",
    publishable: true,
    schema: z.object({
      name: req(80, "Name"),
      category_id: z.number({ error: "Choose a category" }).int().positive("Choose a category"),
      level: z.number().int().min(1).max(3),
      logo_url: asset,
      invert_logo: z.boolean(),
      ...base,
    }),
    defaults: { name: "", category_id: null, level: 2, logo_url: null, invert_logo: false, sort_order: 0, published: true },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, half: true },
      { name: "category_id", label: "Category", type: "select", required: true, half: true, numeric: true, optionsFrom: { resource: "skill-categories", label: "name" } },
      {
        name: "level", label: "Level", type: "select", half: true, numeric: true,
        options: [{ value: "1", label: "Learning" }, { value: "2", label: "Comfortable" }, { value: "3", label: "Strong" }],
      },
      { name: "invert_logo", label: "Show logo in white", type: "switch", half: true, description: "For black logos on the dark background." },
      { name: "logo_url", label: "Logo", type: "image", description: "Upload an image or paste an icon URL (e.g. Devicon)." },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      {
        header: "Logo", className: "w-14", cell: (r) => r.logo_url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={s(r.logo_url)} alt="" className={`size-7 object-contain ${r.invert_logo ? "brightness-0 invert" : ""}`} />
          : <span className="font-cyber text-lg text-neon">{s(r.name)[0]}</span>,
      },
      { header: "Name", cell: (r) => <span className="font-medium">{s(r.name)}</span> },
      { header: "Level", cell: (r) => ["", "Learning", "Comfortable", "Strong"][Number(r.level)] },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.name),
    searchText: (r) => s(r.name),
    groupField: "category_id",
  },

  "skill-categories": {
    resource: "skill-categories",
    singular: "Category",
    plural: "Skill categories",
    description: "Groups shown on the Skills section (e.g. ./web_frontend).",
    publishable: false,
    schema: z.object({ name: req(80, "Name"), sort_order: order }),
    defaults: { name: "", sort_order: 0 },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, half: true, placeholder: "web_frontend" },
      ORDER_FIELD,
    ],
    columns: [
      { header: "Name", cell: (r) => <span className="font-mono text-neon">./{s(r.name)}</span> },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.name),
    searchText: (r) => s(r.name),
  },

  certificates: {
    resource: "certificates",
    singular: "Certificate",
    plural: "Certificates",
    publishable: true,
    schema: z.object({ title: req(160, "Title"), issuer: req(160, "Issuer"), year, image_url: asset, credential_url: optLink, ...base }),
    defaults: { title: "", issuer: "", year: "", image_url: null, credential_url: "", sort_order: 0, published: true },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, half: true },
      { name: "issuer", label: "Issuer", type: "text", required: true, half: true },
      { name: "year", label: "Year / date", type: "text", half: true, placeholder: "2026" },
      { name: "credential_url", label: "Verification URL", type: "text", half: true, placeholder: "https://…" },
      { name: "image_url", label: "Certificate image", type: "image" },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "Image", className: "w-20", cell: (r) => <Thumb src={r.image_url} /> },
      { header: "Title", cell: (r) => <span className="font-medium">{s(r.title)}</span> },
      { header: "Issuer", cell: (r) => s(r.issuer) },
      { header: "Year", cell: (r) => s(r.year) },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.title),
    searchText: (r) => `${s(r.title)} ${s(r.issuer)} ${s(r.year)}`,
  },

  activities: {
    resource: "activities",
    singular: "Activity photo",
    plural: "Activity photos",
    description: "Photos from social activities and events. Each photo is one page of the photo book on your portfolio.",
    publishable: true,
    schema: z.object({
      title: req(160, "Event"),
      date: year,
      caption: opt(1000),
      image_url: z.string({ error: "Upload a photo" }).trim().min(1, "Upload a photo").max(500).regex(ASSET_RE, "Use an uploaded file, a /path or an http(s) URL"),
      ...base,
    }),
    defaults: { title: "", date: "", caption: "", image_url: "", sort_order: 0, published: true },
    fields: [
      { name: "title", label: "Event / activity", type: "text", required: true, half: true, placeholder: "Tech meetup at ISTAD" },
      { name: "date", label: "Date", type: "text", half: true, placeholder: "Mar 2026" },
      { name: "caption", label: "Caption", type: "textarea", rows: 3, placeholder: "What happened, who you met…" },
      { name: "image_url", label: "Photo", type: "image", required: true },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "Photo", className: "w-20", cell: (r) => <Thumb src={r.image_url} /> },
      { header: "Event", cell: (r) => <span className="font-medium">{s(r.title)}</span> },
      { header: "Date", cell: (r) => s(r.date) },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.title),
    searchText: (r) => `${s(r.title)} ${s(r.date)} ${s(r.caption)}`,
  },

  awards: {
    resource: "awards",
    singular: "Award",
    plural: "Awards",
    publishable: true,
    schema: z.object({ title: req(160, "Title"), issuer: req(160, "Issuer"), year, description: opt(4000), image_url: asset, url: optLink, ...base }),
    defaults: { title: "", issuer: "", year: "", description: "", image_url: null, url: "", sort_order: 0, published: true },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, half: true },
      { name: "issuer", label: "Issuer", type: "text", required: true, half: true },
      { name: "year", label: "Year / date", type: "text", half: true },
      { name: "url", label: "Link", type: "text", half: true, placeholder: "https://…" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "image_url", label: "Image", type: "image" },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "Image", className: "w-20", cell: (r) => <Thumb src={r.image_url} /> },
      { header: "Title", cell: (r) => <span className="font-medium">{s(r.title)}</span> },
      { header: "Issuer", cell: (r) => s(r.issuer) },
      { header: "Year", cell: (r) => s(r.year) },
    ],
    title: (r) => s(r.title),
    searchText: (r) => `${s(r.title)} ${s(r.issuer)} ${s(r.description)}`,
  },

  education: {
    resource: "education",
    singular: "School",
    plural: "Education",
    publishable: true,
    schema: z.object({ short_name: req(60, "Short name"), full_name: req(255, "Full name"), description: req(4000, "Description"), is_current: z.boolean(), ...base }),
    defaults: { short_name: "", full_name: "", description: "", is_current: false, sort_order: 0, published: true },
    fields: [
      { name: "short_name", label: "Short name", type: "text", required: true, half: true, placeholder: "NU" },
      { name: "is_current", label: "Currently studying here", type: "switch", half: true },
      { name: "full_name", label: "Full name / programme", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea", required: true },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "School", cell: (r) => <span className="font-medium">{s(r.short_name)}</span> },
      { header: "Full name", cell: (r) => <Muted>{s(r.full_name)}</Muted> },
      { header: "Current", cell: (r) => (r.is_current ? <Badge>Current</Badge> : <span className="text-muted-foreground">—</span>) },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.short_name),
    searchText: (r) => `${s(r.short_name)} ${s(r.full_name)} ${s(r.description)}`,
  },

  experiences: {
    resource: "experiences",
    singular: "Experience",
    plural: "Experience",
    description: "Entries of the Timeline section (e.g. “2024 — Starting out”).",
    publishable: true,
    schema: z.object({ period: req(40, "Period"), title: req(160, "Title"), items: lines, ...base }),
    defaults: { period: "", title: "", items: [], sort_order: 0, published: true },
    fields: [
      { name: "period", label: "Period", type: "text", required: true, half: true, placeholder: "2026 or Now" },
      { name: "title", label: "Title", type: "text", required: true, half: true },
      { name: "items", label: "Details", type: "lines", rows: 4, description: "One bullet per line." },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "Period", cell: (r) => <span className="font-mono text-neon">{s(r.period)}</span> },
      { header: "Title", cell: (r) => <span className="font-medium">{s(r.title)}</span> },
      { header: "Details", className: "hidden md:table-cell", cell: (r) => <Muted>{(r.items as string[]).join(" · ")}</Muted> },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => `${s(r.period)} — ${s(r.title)}`,
    searchText: (r) => `${s(r.period)} ${s(r.title)} ${(r.items as string[]).join(" ")}`,
  },

  "social-links": {
    resource: "social-links",
    singular: "Social link",
    plural: "Social links",
    description: "Buttons in the “Find me” footer.",
    publishable: true,
    schema: z.object({ label: req(60, "Label"), url: link, ...base }),
    defaults: { label: "", url: "", sort_order: 0, published: true },
    fields: [
      { name: "label", label: "Label", type: "text", required: true, half: true, placeholder: "GitHub" },
      { name: "url", label: "URL", type: "text", required: true, half: true, placeholder: "https://…" },
      ORDER_FIELD, PUBLISHED_FIELD,
    ],
    columns: [
      { header: "Label", cell: (r) => <span className="font-medium">{s(r.label)}</span> },
      { header: "URL", cell: (r) => <Muted>{s(r.url)}</Muted> },
      { header: "Order", className: "w-16", cell: (r) => s(r.sort_order) },
    ],
    title: (r) => s(r.label),
    searchText: (r) => `${s(r.label)} ${s(r.url)}`,
  },
};
