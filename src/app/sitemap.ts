import type { MetadataRoute } from "next";
import { INITIAL_TEAM_POSTS, INITIAL_USERS } from "@/lib/mock-data";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/events`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/team`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/pro/makeup`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pro/photo`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pro/wig`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/pro/craft`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/promo`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/community`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/partner`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
  ];

  // Exclude members_only posts from sitemap to protect privacy
  const publicTeamRoutes: MetadataRoute.Sitemap = INITIAL_TEAM_POSTS.filter(
    (post) => post.visibility === "public"
  ).map((post) => ({
    url: `${SITE_URL}/team/${post.id}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  // Use canonical /@handle URLs and exclude members_only profiles
  const publicProfileRoutes: MetadataRoute.Sitemap = INITIAL_USERS.filter(
    (user) => user.visibility === "public"
  ).map((user) => ({
    url: `${SITE_URL}/@${user.handle}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...publicTeamRoutes, ...publicProfileRoutes];
}
