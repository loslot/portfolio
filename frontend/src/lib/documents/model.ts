/*
 * Editable data for the generated documents (CV, cover letter, certificates). The shapes mirror
 * backend/app/schemas CvDocument / CoverLetterDocument. Defaults are built from the public portfolio,
 * then overlaid with whatever the owner saved as defaults in the database.
 */
import type { Portfolio } from "@/lib/api/types";

export interface LevelItem { name: string; level: number }
export interface CvExperience { organization: string; role: string; location: string; start: string; end: string; description: string }
export interface CvEducation { institution: string; degree: string; start: string; end: string; details: string }
export interface CvReference { name: string; title: string; company: string; phone: string; email: string }

export const CV_SECTIONS = ["about", "contact", "languages", "expertise", "interests", "experience", "education", "skills", "references"] as const;
export type CvSection = (typeof CV_SECTIONS)[number];

export interface CvData {
  /** Sections the owner chose not to show in the PDF. */
  hidden: CvSection[];
  name: string;
  role: string;
  /** Same-origin URL of the avatar image (not saved in the documents table, it comes from the profile). */
  avatar_url: string;
  about: string;
  phone: string;
  email: string;
  location: string;
  website: string;
  languages: LevelItem[];
  expertise: string[];
  interests: string[];
  experience: CvExperience[];
  education: CvEducation[];
  skills: LevelItem[];
  references: CvReference[];
}

export interface CoverLetterData {
  sender_name: string;
  sender_role: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  date: string;
  recipient_name: string;
  recipient_title: string;
  recipient_company: string;
  recipient_address: string;
  salutation: string;
  paragraphs: string[];
  closing: string;
  signature_name: string;
}

export interface CertItem {
  key: string;
  kind: "certificate" | "award";
  include: boolean;
  title: string;
  issuer: string;
  date: string;
  notes: string;
  image_url: string | null;
  url: string | null;
}

export interface SavedCert { key: string; include: boolean; title: string; issuer: string; date: string; notes: string }

export interface SavedDocuments {
  cv: Partial<Omit<CvData, "avatar_url">> | null;
  cover_letter: Partial<CoverLetterData> | null;
  certificates: SavedCert[] | null;
  updated_at: string | null;
}

export interface Drafts {
  cv: CvData;
  letter: CoverLetterData;
  certs: CertItem[];
}

export const EMPTY = {
  experience: (): CvExperience => ({ organization: "", role: "", location: "", start: "", end: "", description: "" }),
  education: (): CvEducation => ({ institution: "", degree: "", start: "", end: "", details: "" }),
  reference: (): CvReference => ({ name: "", title: "", company: "", phone: "", email: "" }),
  level: (): LevelItem => ({ name: "", level: 70 }),
};

const plain = (s: string) => s.replace(/\[\[(.*?)\]\]/g, "$1").trim();
const LEVEL_PCT = { 1: 60, 2: 78, 3: 92 } as const;

export function today() {
  return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** CV + cover letter built only from portfolio content (nothing invented: unknown fields stay empty). */
export function portfolioDefaults(data: Portfolio, origin: string): Omit<Drafts, "certs"> {
  const { profile } = data;
  const role = profile.roles[0] ?? "";
  const website = origin.replace(/^https?:\/\//, "");

  const skills = data.skills
    .flatMap((g) => g.technologies)
    .sort((a, b) => b.level - a.level)
    .slice(0, 10)
    .map((t) => ({ name: t.name, level: LEVEL_PCT[t.level] ?? 70 }));

  const cv: CvData = {
    hidden: [],
    name: profile.name,
    role,
    avatar_url: profile.photo_url ?? "",
    about: plain(profile.about || profile.intro),
    phone: "",
    email: profile.email ?? "",
    location: "",
    website,
    languages: [],
    expertise: profile.focus_items.map(plain).slice(0, 8),
    interests: [],
    experience: data.experiences.map((e) => ({
      organization: e.title,
      role: "",
      location: "",
      start: e.period,
      end: "",
      description: e.items.map((i) => `• ${plain(i)}`).join("\n"),
    })),
    education: data.education.map((e) => ({
      institution: e.full_name || e.short_name,
      degree: plain(e.description),
      start: "",
      end: e.is_current ? "Present" : "",
      details: "",
    })),
    skills,
    references: [],
  };

  const focus = profile.focus_items.slice(0, 3).map(plain).join(", ");
  const letter: CoverLetterData = {
    sender_name: profile.name,
    sender_role: role,
    phone: "",
    email: profile.email ?? "",
    address: "",
    website,
    date: "", // empty = the date of download
    recipient_name: "Hiring Manager",
    recipient_title: "",
    recipient_company: "",
    recipient_address: "",
    salutation: "Dear Hiring Manager,",
    paragraphs: [
      `I am writing to express my interest in the ${role || "open"} position at your company. ${plain(profile.intro)}`,
      focus
        ? `My work focuses on ${focus}. I enjoy turning ideas into reliable, well-designed products, and I take care of the details from the database to the interface.`
        : "I enjoy turning ideas into reliable, well-designed products, and I take care of the details from the database to the interface.",
      "I would welcome the opportunity to discuss how I can contribute to your team. Thank you for your time and consideration.",
    ],
    closing: "Sincerely,",
    signature_name: profile.name,
  };

  return { cv, letter };
}

export function certificateItems(data: Portfolio): CertItem[] {
  return [
    ...data.certificates.map((c) => ({
      key: `c${c.id}`, kind: "certificate" as const, include: true,
      title: c.title, issuer: c.issuer, date: c.year ?? "", notes: "", image_url: c.image_url, url: c.credential_url,
    })),
    ...data.awards.map((a) => ({
      key: `a${a.id}`, kind: "award" as const, include: false,
      title: a.title, issuer: a.issuer, date: a.year ?? "", notes: a.description ?? "", image_url: a.image_url, url: a.url,
    })),
  ];
}

/**
 * Saved certificate settings applied to the live portfolio list: saved order, include flags and
 * edits first; items deleted from the portfolio are dropped; new items are appended with defaults.
 */
function mergeCerts(items: CertItem[], saved: SavedCert[] | null): CertItem[] {
  if (!saved) return items;
  const byKey = new Map(items.map((c) => [c.key, c]));
  const out: CertItem[] = [];
  for (const s of saved) {
    const live = byKey.get(s.key);
    if (!live) continue;
    out.push({ ...live, include: s.include, title: s.title || live.title, issuer: s.issuer || live.issuer, date: s.date || live.date, notes: s.notes });
    byKey.delete(s.key);
  }
  return [...out, ...byKey.values()];
}

/** Portfolio defaults, overlaid with the saved defaults (only keys that exist in the saved JSON). */
export function buildDrafts(data: Portfolio, saved: SavedDocuments | null, origin: string): Drafts {
  const base = portfolioDefaults(data, origin);
  const cv = { ...base.cv, ...(saved?.cv ?? {}), avatar_url: base.cv.avatar_url };
  const letter = { ...base.letter, ...(saved?.cover_letter ?? {}) };
  return { cv, letter, certs: mergeCerts(certificateItems(data), saved?.certificates ?? null) };
}

/** What the admin saves: the client-only avatar URL and live image/link fields are left out. */
export function toSaved(d: Drafts) {
  const { avatar_url: _avatar, ...cv } = d.cv;
  void _avatar;
  return {
    cv,
    cover_letter: d.letter,
    certificates: d.certs.map(({ key, include, title, issuer, date, notes }) => ({ key, include, title, issuer, date, notes })),
  };
}
