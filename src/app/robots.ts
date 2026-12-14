import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const DISALLOWED_PATHS = [
  "/api/",
  "/auth/",
  "/chat",
  "/login",
  "/onboarding",
  "/saved",
  "/settings",
  "/u/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/og"],
        disallow: DISALLOWED_PATHS,
      },
      {
        // Naver Search Crawler (Yeti)
        userAgent: "Yeti",
        allow: ["/", "/api/og"],
        disallow: DISALLOWED_PATHS,
      },
      {
        // Daum / Kakao Search Crawler
        userAgent: "Daumoa",
        allow: ["/", "/api/og"],
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/api/og"],
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
