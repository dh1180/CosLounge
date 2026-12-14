import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "프로필 초기 설정",
  description: "코스라운지 고유 @아이디와 활동 정보를 설정합니다.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
