import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { officialSchedule } from "@/lib/official-schedule";
import { listPublicSitemapEntries } from "@/lib/supabase/server-queries";

export const dynamic = "force-dynamic";

const pages = [
  "/", "/events", "/team", "/pro/makeup", "/pro/photo", "/pro/wig", "/pro/craft",
  "/promo", "/community", "/partner", "/mascots", "/guidelines", "/terms", "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ teams, profiles, community }, { events }] = await Promise.all([
    listPublicSitemapEntries(), officialSchedule(),
  ]);
  // Only include lastmod where a real update timestamp is available.
  return [
    ...pages.map(path => ({ url: SITE_URL + path })),
    ...events.map(event => ({ url: `${SITE_URL}/events/${encodeURIComponent(event.id)}` })),
    ...teams.map(({ id, lastModified }) => ({
      url: `${SITE_URL}/team/${encodeURIComponent(id)}`, lastModified,
    })),
    ...profiles.map(({ id, lastModified }) => ({
      url: `${SITE_URL}/@${encodeURIComponent(id)}`, lastModified,
    })),
    ...community.map(({ id, lastModified }) => ({
      url: `${SITE_URL}/community/post/${encodeURIComponent(id)}`, lastModified,
    })),
  ];
}
