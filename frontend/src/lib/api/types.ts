// Mirrors backend/app/schemas. Keep in sync with the FastAPI response models.

export interface ContentBase {
  id: number;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  name: string;
  site_title: string;
  meta_description: string;
  roles: string[];
  intro: string;
  /** `[[text]]` marks a highlighted phrase. */
  about: string;
  focus_items: string[];
  photo_url: string | null;
  cv_url: string | null;
  cv_filename: string | null;
  email: string | null;
  timeline_title: string;
  updated_at: string;
}

export interface SocialLink extends ContentBase { label: string; url: string }
export interface SkillCategory { id: number; name: string; sort_order: number }
export interface Technology extends ContentBase {
  name: string;
  level: 1 | 2 | 3;
  logo_url: string | null;
  invert_logo: boolean;
  category_id: number;
}
export interface SkillGroup extends SkillCategory { technologies: Technology[] }
export interface ProjectLink { id?: number; label: string; url: string }
export interface Project extends ContentBase {
  name: string;
  category: string;
  image_url: string | null;
  description: string;
  stack: string[];
  links: ProjectLink[];
}
export interface Certificate extends ContentBase {
  title: string;
  issuer: string;
  year: string | null;
  image_url: string | null;
  credential_url: string | null;
}
export interface Award extends ContentBase {
  title: string;
  issuer: string;
  year: string | null;
  description: string | null;
  image_url: string | null;
  url: string | null;
}
export interface ActivityPhoto extends ContentBase {
  title: string;
  date: string | null;
  caption: string | null;
  image_url: string;
}
export interface Education extends ContentBase {
  short_name: string;
  full_name: string;
  description: string;
  is_current: boolean;
}
export interface Experience extends ContentBase { period: string; title: string; items: string[] }

export interface Portfolio {
  profile: Profile;
  social_links: SocialLink[];
  skills: SkillGroup[];
  projects: Project[];
  certificates: Certificate[];
  awards: Award[];
  activities: ActivityPhoto[];
  education: Education[];
  experiences: Experience[];
}

export interface Stats {
  counts: Record<string, { total: number; published: number }>;
  uploads: number;
}

export interface Admin { id: number; username: string }
