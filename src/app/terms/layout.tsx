import { publicPageMetadata } from "@/lib/share-metadata";

export const metadata = publicPageMetadata({
  title: "서비스 이용약관",
  description:
    "코스라운지(CosLounge) 서비스 이용 조건, 회원 의무, 당사자 간 직접 거래 원칙 및 콘텐츠 저작권 정책을 안내합니다.",
  path: "/terms",
});

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
