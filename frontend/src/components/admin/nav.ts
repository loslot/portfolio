import { Award, BookOpen, FileText, Images, Briefcase, FolderKanban, GraduationCap, KeyRound, LayoutDashboard, Link2, ScrollText, UserRound, Wrench } from "lucide-react";

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/profile", label: "Profile", icon: UserRound },
  { href: "/admin/documents", label: "CV & documents", icon: FileText },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/technologies", label: "Technologies", icon: Wrench },
  { href: "/admin/certificates", label: "Certificates", icon: ScrollText },
  { href: "/admin/awards", label: "Awards", icon: Award },
  { href: "/admin/activities", label: "Activity photos", icon: Images },
  { href: "/admin/education", label: "Education", icon: GraduationCap },
  { href: "/admin/experience", label: "Experience", icon: Briefcase },
  { href: "/admin/social-links", label: "Social links", icon: Link2 },
  { href: "/admin/account", label: "Account", icon: KeyRound },
] as const;

export const VIEW_SITE_ICON = BookOpen;
