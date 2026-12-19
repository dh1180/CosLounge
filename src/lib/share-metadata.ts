import type { Metadata } from "next";

export const DEFAULT_SHARE_IMAGE = "/brand/coslounge-duo.jpg";

export function publicPageMetadata({
  title, description, path, article,
}: {
  title: string;
  description: string;
  path: string;
  article?: { publishedTime: string; modifiedTime: string };
}): Metadata {
  // Shared images never embed the post's photos or other personal media.
  const images = [{ url: DEFAULT_SHARE_IMAGE, width: 1200, height: 600, alt: "코스라운지" }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...(article ? { type: "article", ...article } : { type: "website" }),
      title, description, url: path, images, siteName: "코스라운지", locale: "ko_KR",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function shareImageCacheControl(params: URLSearchParams) {
  // Decide from the URL, even if a just-hidden item now yields a generic fallback.
  if (params.get("type") === "profile" || params.has("id") || params.has("handle")) {
    return "private, no-store";
  }
  if (params.get("type") === "events") return "public, max-age=60, s-maxage=300";
  return "public, max-age=3600, s-maxage=86400";
}

export function communityPage(
  post: { id: string; createdAt: string; updatedAt: string },
  display: { heading: string; body: string; tags: string[] },
  board: string,
) {
  const date = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul" })
    .format(new Date(post.createdAt));
  const [first, ...rest] = display.body.trim().split(/\r?\n/);
  const tagLine = display.tags.map(tag => "#" + tag).join(" ");
  const title = display.heading || first || tagLine || `${board} · ${date}`;
  const description = [display.body, tagLine].filter(Boolean).join(" ").replace(/\s+/g, " ");
  const metadata = publicPageMetadata({
    title: Array.from(title).slice(0, 65).join(""),
    description: Array.from(description).slice(0, 160).join("") || title,
    path: `/community/post/${encodeURIComponent(post.id)}`,
    article: { publishedTime: post.createdAt, modifiedTime: post.updatedAt },
  });
  const firstIsHeading = !display.heading && first && first.length <= 65;
  return {
    metadata, date,
    heading: display.heading || (firstIsHeading ? first : board),
    body: firstIsHeading ? rest.join("\n").trimStart() : display.body,
  };
}
