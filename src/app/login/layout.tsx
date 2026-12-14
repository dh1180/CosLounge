import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "로그인 · 회원가입",
  description: "코스라운지(CosLounge) 이메일 또는 소셜 계정 로그인 페이지입니다.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
