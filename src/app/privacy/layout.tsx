import { publicPageMetadata } from "@/lib/share-metadata";

export const metadata = publicPageMetadata({
  title: "개인정보처리방침",
  description:
    "코스라운지(CosLounge)의 개인정보 수집 항목, 이용 목적, 보유·파기 절차, 국외 처리 위탁 및 이용자 권리 행사 방법을 안내합니다.",
  path: "/privacy",
});

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
