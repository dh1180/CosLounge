import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildProCategoryJsonLd,
  PRO_SEO_META,
} from "@/lib/seo";
import { PRO_CATEGORY_META, ProCategory } from "@/lib/types";

function parseCategory(raw: string): {
  validCategory: ProCategory;
  isKnown: boolean;
} {
  if (
    raw === "makeup" ||
    raw === "photo" ||
    raw === "wig" ||
    raw === "craft"
  ) {
    return { validCategory: raw, isKnown: true };
  }
  return { validCategory: "makeup", isKnown: false };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const { validCategory, isKnown } = parseCategory(category);
  const seo = PRO_SEO_META[validCategory];

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical: `/pro/${validCategory}`,
    },
    ...(isKnown
      ? {}
      : {
          robots: {
            index: false,
            follow: false,
          },
        }),
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: `/pro/${validCategory}`,
      images: [
        {
          url: `/api/og?type=pro&category=${validCategory}`,
          width: 1200,
          height: 630,
          alt: `${seo.title} — 코스라운지`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [`/api/og?type=pro&category=${validCategory}`],
    },
  };
}

export default async function ProCategoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const { validCategory } = parseCategory(category);
  const meta = PRO_CATEGORY_META[validCategory];

  return (
    <>
      <JsonLd data={buildProCategoryJsonLd(validCategory)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: meta.label, path: `/pro/${validCategory}` },
        ])}
      />
      {children}
    </>
  );
}
