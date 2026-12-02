import type { Metadata } from "next";
import { Suspense } from "react";

import { Cursor, Scene } from "@/components/site/effects";
import { Hero } from "@/components/site/hero";
import { ActivityBook } from "@/components/site/activity-book";
import { SiteNav, type NavItem } from "@/components/site/nav";
import { About, Contact, Credentials, Journey, Projects, Skills } from "@/components/site/sections";
import { BackendUnavailableError, getPortfolio } from "@/lib/api/server";

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { profile } = await getPortfolio();
    return { title: profile.site_title, description: profile.meta_description };
  } catch {
    return {};
  }
}

// The content is fetched from the API on every request (no caching) and streamed in,
// so changes made in the admin dashboard are visible on the next page load.
export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Portfolio />
    </Suspense>
  );
}

function Loading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-ink" aria-busy="true">
      <span className="label animate-pulse text-mist/60">Loading</span>
    </main>
  );
}

async function Portfolio() {
  let data;
  try {
    data = await getPortfolio();
  } catch (err) {
    if (!(err instanceof BackendUnavailableError)) throw err;
    console.error(err.message);
    return (
      <main className="grid min-h-dvh place-items-center bg-ink p-6 text-center">
        <div>
          <p className="text-2xl font-semibold text-paper">Portfolio is starting up…</p>
          <p className="mt-2 text-mist/70">The API is not reachable right now. Please refresh in a moment.</p>
        </div>
      </main>
    );
  }

  const { profile } = data;
  const nav: NavItem[] = [
    { id: "home", label: "Home" },
    { id: "about", label: "About" },
    data.skills.length ? { id: "skills", label: "Skills" } : null,
    data.education.length ? { id: "education", label: "Education" } : null,
    data.experiences.length ? { id: "timeline", label: "Experience" } : null,
    data.certificates.length || data.awards.length ? { id: "credentials", label: "Achievements" } : null,
    data.activities.length ? { id: "activities", label: "Activities" } : null,
    data.projects.length ? { id: "projects", label: "Portfolio" } : null,
    { id: "contact", label: "Contact" },
  ].filter((x): x is NavItem => x !== null);

  return (
    <div id="top" className="bg-ink">
      <Cursor />
      <SiteNav items={nav} />
      <Scene overlap={false}>
        <Hero profile={profile} data={data} />
      </Scene>
      <main>
        <Scene tone="light">
          <About profile={profile} data={data} />
        </Scene>
        {data.skills.length > 0 && (
          <Scene>
            <Skills groups={data.skills} />
          </Scene>
        )}
        {(data.education.length > 0 || data.experiences.length > 0) && (
          <Scene tone="light">
            <Journey title={profile.timeline_title} education={data.education} experiences={data.experiences} />
          </Scene>
        )}
        {(data.certificates.length > 0 || data.awards.length > 0) && (
          <Scene>
            <Credentials certificates={data.certificates} awards={data.awards} />
          </Scene>
        )}
        {data.activities.length > 0 && (
          <Scene tone="light">
            <ActivityBook photos={data.activities} profile={profile} />
          </Scene>
        )}
        {data.projects.length > 0 && (
          <Scene recede={false}>
            <Projects projects={data.projects} />
          </Scene>
        )}
      </main>
      <Scene recede={false}>
        <Contact profile={profile} links={data.social_links} />
      </Scene>
    </div>
  );
}
