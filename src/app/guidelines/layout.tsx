import { publicPageMetadata } from "@/lib/share-metadata";

export const metadata = publicPageMetadata({
  title: "커뮤니티 · 안전 · 청소년 보호 가이드라인",
  description:
    "성인·미성년 안전 매칭, 촬영 동의, 저작권·초상권 존중, 노쇼 및 분쟁 대응을 위한 코스라운지 커뮤니티 안전 가이드라인입니다.",
  path: "/guidelines",
});

export default function GuidelinesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
