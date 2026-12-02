/*
 * A4 PDF templates (CV, cover letter, certificates), rendered in the browser with @react-pdf/renderer.
 * This module is heavy, so it is only ever loaded with a dynamic import when a PDF is generated.
 * Units are PDF points: A4 = 595.28 × 841.89 pt (210 × 297 mm).
 */
import { Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View, pdf } from "@react-pdf/renderer";
import type { ReactNode } from "react";

import type { CertItem, CoverLetterData, CvData, CvSection } from "@/lib/documents/model";

// ------------------------------------------------------------------ fonts & palette

let fontsReady = false;
/** `base` is the fonts folder (a URL in the browser, a path in tests). */
export function registerFonts(dir = `${location.origin}/fonts`) {
  if (fontsReady) return;
  const base = `${dir}/google-sans`;
  Font.register({
    family: "GSans",
    fonts: [
      { src: `${base}-400.woff`, fontWeight: 400 },
      { src: `${base}-500.woff`, fontWeight: 500 },
      { src: `${base}-700.woff`, fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]); // never split words with hyphens
  fontsReady = true;
}

const C = {
  charcoal: "#24282F",
  charcoalSoft: "#3A404A",
  blue: "#1F4BA5",
  blueDeep: "#143375",
  blueLight: "#7FA3E8",
  ink: "#111827",
  body: "#3F4A5A",
  muted: "#6B7686",
  rule: "#D5DBE4",
  track: "#E3E8F0",
  white: "#FFFFFF",
};

// ------------------------------------------------------------------ icons (stroke paths, 24 × 24)

const ICONS = {
  phone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6",
  pin: "M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
};
type IconName = keyof typeof ICONS;

function Icon({ name, color, size = 9 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size}>
      <Path d={ICONS[name]} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const has = (s?: string | null) => !!s && s.trim().length > 0;
const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
const lines = (s: string) => s.split(/\n+/).map((l) => l.trim()).filter(Boolean);

// ------------------------------------------------------------------ CV

const SIDEBAR = 205;
const cv = StyleSheet.create({
  page: { fontFamily: "GSans", fontSize: 8.6, color: C.body, paddingTop: 34, paddingBottom: 34, lineHeight: 1.45 },
  sidebarBg: { position: "absolute", top: 0, bottom: 0, left: 0, width: SIDEBAR, backgroundColor: C.charcoal },
  banner: { position: "absolute", top: 40, left: 150, right: 0, height: 118, backgroundColor: C.blue, paddingLeft: 78, paddingRight: 30, justifyContent: "center" },
  bannerStripe: { position: "absolute", top: 158, left: 150, right: 0, height: 5, backgroundColor: C.blueDeep },
  avatarRing: { position: "absolute", top: 22, left: 26, width: 154, height: 154, borderRadius: 77, backgroundColor: C.white, padding: 6 },
  avatar: { width: 142, height: 142, borderRadius: 71 },
  initials: { width: 142, height: 142, borderRadius: 71, backgroundColor: C.charcoalSoft, alignItems: "center", justifyContent: "center" },
  name: { color: C.white, fontSize: 27, fontWeight: 700, lineHeight: 1.05, letterSpacing: -0.4 },
  role: { color: "#DCE6FA", fontSize: 10.5, marginTop: 6, letterSpacing: 2.2, textTransform: "uppercase", fontWeight: 500 },
  row: { flexDirection: "row" },
  left: { width: SIDEBAR, paddingLeft: 24, paddingRight: 20, color: "#C9D0DA" },
  right: { flex: 1, paddingLeft: 24, paddingRight: 30 },
  sideHead: { color: C.white, fontSize: 11.5, fontWeight: 700, marginTop: 16, marginBottom: 2 },
  sideRule: { width: 26, height: 2, backgroundColor: C.blueLight, marginBottom: 7, borderRadius: 1 },
  contactRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 5 },
  contactIcon: { width: 17, height: 17, borderRadius: 8.5, backgroundColor: C.blue, alignItems: "center", justifyContent: "center", marginRight: 7 },
  bullet: { flexDirection: "row", marginBottom: 2.5 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.blueLight, marginTop: 4, marginRight: 7 },
  pill: { alignSelf: "flex-start", backgroundColor: C.blue, borderRadius: 20, paddingVertical: 3.5, paddingHorizontal: 14, marginTop: 16, marginBottom: 9 },
  pillText: { color: C.white, fontSize: 10, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase" },
  entry: { flexDirection: "row", marginBottom: 9 },
  rail: { width: 9, alignItems: "center", marginRight: 9 },
  railDot: { width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.5, borderColor: C.blue, backgroundColor: C.white, marginTop: 2.5 },
  railLine: { flex: 1, width: 1, backgroundColor: C.rule, marginTop: 2 },
  entryHead: { flexDirection: "row", justifyContent: "space-between" },
  entryTitle: { color: C.ink, fontSize: 10, fontWeight: 700, flex: 1, paddingRight: 8 },
  entryDate: { color: C.blue, fontSize: 8, fontWeight: 500 },
  entrySub: { color: C.blue, fontSize: 8.5, fontWeight: 500, marginTop: 1 },
  barTrack: { height: 4.5, borderRadius: 3, marginTop: 3 },
  skillGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  skill: { width: "47%", marginBottom: 7 },
  refGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  ref: { width: "47%", marginBottom: 8 },
});

function Bar({ value, track, fill }: { value: number; track: string; fill: string }) {
  return (
    <View style={[cv.barTrack, { backgroundColor: track }]}>
      <View style={{ width: `${clamp(value)}%`, height: "100%", borderRadius: 3, backgroundColor: fill }} />
    </View>
  );
}

function SideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <View wrap={false}>
        <Text style={cv.sideHead}>{title}</Text>
        <View style={cv.sideRule} />
      </View>
      {children}
    </View>
  );
}

function Pill({ title }: { title: string }) {
  return (
    <View style={cv.pill}>
      <Text style={cv.pillText}>{title}</Text>
    </View>
  );
}

function Entry({ title, sub, date, body, last }: { title: string; sub?: string; date?: string; body?: string; last?: boolean }) {
  return (
    <View style={cv.entry} wrap={false}>
      <View style={cv.rail}>
        <View style={cv.railDot} />
        {!last && <View style={cv.railLine} />}
      </View>
      <View style={{ flex: 1 }}>
        <View style={cv.entryHead}>
          <Text style={cv.entryTitle}>{title}</Text>
          {has(date) && <Text style={cv.entryDate}>{date}</Text>}
        </View>
        {has(sub) && <Text style={cv.entrySub}>{sub}</Text>}
        {has(body) && <View style={{ marginTop: 3 }}>{lines(body!).map((l, i) => <Text key={i}>{l}</Text>)}</View>}
      </View>
    </View>
  );
}

const span = (a: string, b: string) => [a, b].filter(has).join(" – ");

export function CvPage({ d, avatar }: { d: CvData; avatar: string | null }) {
  const show = (k: CvSection) => !d.hidden?.includes(k);
  const contacts: [IconName, string][] = ([["phone", d.phone], ["mail", d.email], ["pin", d.location], ["globe", d.website]] as [IconName, string][]).filter(([, v]) => has(v));
  const experience = d.experience.filter((e) => has(e.organization) || has(e.role));
  const education = d.education.filter((e) => has(e.institution) || has(e.degree));
  const skills = d.skills.filter((s) => has(s.name));
  const languages = d.languages.filter((s) => has(s.name));
  const references = d.references.filter((r) => has(r.name));
  const initials = d.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <Page size="A4" style={cv.page}>
      <View style={cv.sidebarBg} fixed />
      <View style={cv.banner}>
        <Text style={cv.name}>{d.name || " "}</Text>
        {has(d.role) && <Text style={cv.role}>{d.role}</Text>}
      </View>
      <View style={cv.bannerStripe} />
      <View style={cv.avatarRing}>
        {avatar ? (
          // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt attribute
          <Image src={avatar} style={cv.avatar} />
        ) : (
          <View style={cv.initials}><Text style={{ color: C.white, fontSize: 40, fontWeight: 700 }}>{initials}</Text></View>
        )}
      </View>

      <View style={[cv.row, { marginTop: 150 }]}>
        {/* ---- sidebar */}
        <View style={cv.left}>
          {show("about") && has(d.about) && (
            <SideSection title="About Me">
              <Text>{d.about}</Text>
            </SideSection>
          )}
          {show("contact") && contacts.length > 0 && (
            <SideSection title="Contact">
              {contacts.map(([icon, value]) => (
                <View key={icon} style={cv.contactRow}>
                  <View style={cv.contactIcon}><Icon name={icon} color={C.white} size={8.5} /></View>
                  <Text style={{ flex: 1, paddingTop: 3 }}>{value}</Text>
                </View>
              ))}
            </SideSection>
          )}
          {show("languages") && languages.length > 0 && (
            <SideSection title="Language">
              {languages.map((l, i) => (
                <View key={i} style={{ marginBottom: 6 }} wrap={false}>
                  <Text style={{ color: C.white }}>{l.name}</Text>
                  <Bar value={l.level} track={C.charcoalSoft} fill={C.blueLight} />
                </View>
              ))}
            </SideSection>
          )}
          {show("expertise") && d.expertise.some(has) && (
            <SideSection title="Expertise">
              {d.expertise.filter(has).map((x, i) => (
                <View key={i} style={cv.bullet}><View style={cv.dot} /><Text style={{ flex: 1 }}>{x}</Text></View>
              ))}
            </SideSection>
          )}
          {show("interests") && d.interests.some(has) && (
            <SideSection title="Interests">
              {d.interests.filter(has).map((x, i) => (
                <View key={i} style={cv.bullet}><View style={cv.dot} /><Text style={{ flex: 1 }}>{x}</Text></View>
              ))}
            </SideSection>
          )}
        </View>

        {/* ---- main column */}
        <View style={cv.right}>
          {show("experience") && experience.length > 0 && (
            <View>
              <Pill title="Experience" />
              {experience.map((e, i) => (
                <Entry key={i} last={i === experience.length - 1} title={e.organization || e.role} sub={[e.organization ? e.role : "", e.location].filter(has).join(" · ")} date={span(e.start, e.end)} body={e.description} />
              ))}
            </View>
          )}
          {show("education") && education.length > 0 && (
            <View>
              <Pill title="Education" />
              {education.map((e, i) => (
                <Entry key={i} last={i === education.length - 1} title={e.institution || e.degree} sub={e.institution ? e.degree : ""} date={span(e.start, e.end)} body={e.details} />
              ))}
            </View>
          )}
          {show("skills") && skills.length > 0 && (
            <View wrap={false}>
              <Pill title="Skills Summary" />
              <View style={cv.skillGrid}>
                {skills.map((s, i) => (
                  <View key={i} style={cv.skill}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ color: C.ink, fontWeight: 500 }}>{s.name}</Text>
                      <Text style={{ color: C.muted, fontSize: 7.5 }}>{clamp(s.level)}%</Text>
                    </View>
                    <Bar value={s.level} track={C.track} fill={C.blue} />
                  </View>
                ))}
              </View>
            </View>
          )}
          {show("references") && references.length > 0 && (
            <View wrap={false}>
              <Pill title="Reference" />
              <View style={cv.refGrid}>
                {references.map((r, i) => (
                  <View key={i} style={cv.ref}>
                    <Text style={{ color: C.ink, fontSize: 9.5, fontWeight: 700 }}>{r.name}</Text>
                    {has(r.title) && <Text style={{ color: C.blue, fontWeight: 500 }}>{[r.title, r.company].filter(has).join(", ")}</Text>}
                    {!has(r.title) && has(r.company) && <Text style={{ color: C.blue, fontWeight: 500 }}>{r.company}</Text>}
                    {has(r.phone) && <Text>Phone: {r.phone}</Text>}
                    {has(r.email) && <Text>Email: {r.email}</Text>}
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </View>
    </Page>
  );
}

// ------------------------------------------------------------------ cover letter

const cl = StyleSheet.create({
  page: { fontFamily: "GSans", fontSize: 10.2, color: C.body, paddingTop: 70, paddingBottom: 80, paddingHorizontal: 58, lineHeight: 1.6 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  name: { color: C.blue, fontSize: 28, fontWeight: 700, lineHeight: 1.05, letterSpacing: -0.4 },
  role: { color: C.muted, fontSize: 9.5, letterSpacing: 2, textTransform: "uppercase", marginTop: 6, fontWeight: 500 },
  contact: { alignItems: "flex-end", fontSize: 8.6, color: C.body, lineHeight: 1.3 },
  contactRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  rule: { height: 1.2, backgroundColor: C.rule, marginTop: 22, marginBottom: 22 },
  ruleAccent: { position: "absolute", left: 0, top: -0.6, width: 64, height: 2.4, backgroundColor: C.blue },
});

const CORNER = 130;
/** Layered triangles in the top-right corner; the bottom-left one is the same shape turned 180°. */
function Corner({ at }: { at: "top-right" | "bottom-left" }) {
  const W = CORNER;
  const flip = at === "bottom-left";
  const pt = (x: number, y: number) => (flip ? `${W - x} ${W - y}` : `${x} ${y}`);
  const poly = (pts: [number, number][]) => `M${pts.map(([x, y]) => pt(x, y)).join(" L")} Z`;
  return (
    <Svg width={W} height={W} viewBox={`0 0 ${W} ${W}`} style={flip ? { position: "absolute", bottom: 0, left: 0 } : { position: "absolute", top: 0, right: 0 }} fixed>
      <Path d={poly([[28, 0], [W, 0], [W, W - 28]])} fill={C.blue} />
      <Path d={poly([[70, 0], [W, 0], [W, W - 70]])} fill={C.blueDeep} />
      <Path d={poly([[10, 0], [18, 0], [W, W - 18], [W, W - 10]])} fill={C.blueLight} />
    </Svg>
  );
}

export function CoverLetterPage({ d }: { d: CoverLetterData }) {
  const contacts: [IconName, string][] = ([["phone", d.phone], ["mail", d.email], ["pin", d.address], ["globe", d.website]] as [IconName, string][]).filter(([, v]) => has(v));
  const recipient = [d.recipient_title, d.recipient_company, ...lines(d.recipient_address)].filter(has);
  return (
    <Page size="A4" style={cl.page}>
      <Corner at="top-right" />
      <Corner at="bottom-left" />
      <View style={cl.header}>
        <View style={{ maxWidth: 260 }}>
          <Text style={cl.name}>{d.sender_name || " "}</Text>
          {has(d.sender_role) && <Text style={cl.role}>{d.sender_role}</Text>}
        </View>
        {contacts.length > 0 && (
          <View style={[cl.contact, { maxWidth: 210 }]}>
            {contacts.map(([icon, v]) => (
              <View key={icon} style={cl.contactRow}>
                <Text style={{ textAlign: "right", marginRight: 6 }}>{v}</Text>
                <Icon name={icon} color={C.blue} size={9} />
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={cl.rule}><View style={cl.ruleAccent} /></View>

      {has(d.date) && <Text style={{ color: C.muted, marginBottom: 16 }}>{d.date}</Text>}
      {(has(d.recipient_name) || recipient.length > 0) && (
        <View style={{ marginBottom: 18 }}>
          {has(d.recipient_name) && <Text style={{ color: C.ink, fontWeight: 700 }}>{d.recipient_name}</Text>}
          {recipient.map((l, i) => <Text key={i}>{l}</Text>)}
        </View>
      )}
      {has(d.salutation) && <Text style={{ color: C.ink, fontWeight: 500, marginBottom: 12 }}>{d.salutation}</Text>}
      {d.paragraphs.filter(has).map((p, i) => (
        <Text key={i} style={{ marginBottom: 11, textAlign: "justify" }}>{p}</Text>
      ))}
      <View wrap={false} style={{ marginTop: 14 }}>
        {has(d.closing) && <Text>{d.closing}</Text>}
        <View style={{ width: 150, height: 1, backgroundColor: C.rule, marginTop: 34, marginBottom: 6 }} />
        <Text style={{ color: C.blue, fontSize: 13, fontWeight: 700 }}>{d.signature_name}</Text>
        {has(d.sender_role) && <Text style={{ color: C.muted, fontSize: 9 }}>{d.sender_role}</Text>}
      </View>
    </Page>
  );
}

// ------------------------------------------------------------------ certificates

export type PreparedCert = CertItem & { img: { src: string; ratio: number } | null };

const ct = StyleSheet.create({
  page: { fontFamily: "GSans", fontSize: 9.5, color: C.body, paddingTop: 48, paddingBottom: 54, paddingHorizontal: 48 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kicker: { color: C.blue, fontSize: 8, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" },
  title: { color: C.ink, fontSize: 21, fontWeight: 700, lineHeight: 1.15, marginTop: 14, letterSpacing: -0.3 },
  meta: { color: C.blue, fontSize: 10.5, fontWeight: 500, marginTop: 5 },
  frame: { marginTop: 22, alignItems: "center", justifyContent: "center", backgroundColor: "#F4F6FA", borderRadius: 8, padding: 14 },
  footer: { position: "absolute", left: 48, right: 48, bottom: 26, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted, borderTopWidth: 0.8, borderTopColor: C.rule, paddingTop: 7 },
});

const FRAME_W = 595.28 - 96 - 28; // page width − padding − frame padding
const FRAME_H = 470;

export function CertificatePage({ c, index, total, owner }: { c: PreparedCert; index: number; total: number; owner: string }) {
  let w = FRAME_W, h = FRAME_H;
  if (c.img) {
    if (FRAME_W / c.img.ratio <= FRAME_H) h = FRAME_W / c.img.ratio;
    else w = FRAME_H * c.img.ratio;
  }
  return (
    <Page size="A4" style={ct.page}>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, backgroundColor: C.blue }} fixed />
      <View style={ct.top}>
        <Text style={ct.kicker}>{c.kind === "award" ? "Award" : "Certificate"}</Text>
        <Text style={{ color: C.muted, fontSize: 8 }}>{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</Text>
      </View>
      <Text style={ct.title}>{c.title || "Untitled"}</Text>
      {(has(c.issuer) || has(c.date)) && <Text style={ct.meta}>{[c.issuer, c.date].filter(has).join("  ·  ")}</Text>}
      <View style={ct.frame}>
        {c.img ? (
          // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt attribute
          <Image src={c.img.src} style={{ width: w, height: h }} />
        ) : (
          <View style={{ alignItems: "center" }}>
            <View style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 3, borderColor: C.blue, marginBottom: 10 }} />
            <Text style={{ color: C.muted }}>No image available for this item</Text>
          </View>
        )}
      </View>
      {has(c.notes) && <Text style={{ marginTop: 14, lineHeight: 1.55 }}>{c.notes}</Text>}
      {has(c.url) && <Text style={{ marginTop: 6, color: C.blue, fontSize: 8.5 }}>Verify: {c.url}</Text>}
      <View style={ct.footer} fixed>
        <Text>{owner}</Text>
        <Text>Certificates &amp; awards</Text>
      </View>
    </Page>
  );
}

// ------------------------------------------------------------------ render

export type PdfPart =
  | { kind: "cv"; data: CvData; avatar: string | null }
  | { kind: "letter"; data: CoverLetterData }
  | { kind: "certs"; items: PreparedCert[]; owner: string };

export function PdfDocument({ parts, title, author }: { parts: PdfPart[]; title: string; author: string }) {
  return (
    <Document title={title} author={author} creator={author} producer={author} language="en">
      {parts.map((p, i) =>
        p.kind === "cv" ? <CvPage key={i} d={p.data} avatar={p.avatar} />
        : p.kind === "letter" ? <CoverLetterPage key={i} d={p.data} />
        : p.items.map((c, j) => <CertificatePage key={`${i}-${j}`} c={c} index={j} total={p.items.length} owner={p.owner} />),
      )}
    </Document>
  );
}

export async function renderPdf(parts: PdfPart[], title: string, author: string): Promise<Blob> {
  registerFonts();
  return pdf(<PdfDocument parts={parts} title={title} author={author} />).toBlob();
}
