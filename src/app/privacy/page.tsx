import Link from "next/link";
import { getContactEmail } from "@/lib/env";

export default function PrivacyPage() {
  const contactEmail = getContactEmail();

  return (
    <article className="max-w-3xl mx-auto py-8 space-y-6">
      <header className="border-b border-[var(--line)] pb-5 space-y-2">
        <p className="text-xs font-bold text-[var(--accent)] tracking-wide">
          PRIVACY POLICY
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
          코스라운지(CosLounge) 개인정보처리방침
        </h1>
        <p className="text-sm text-[var(--sub)]">
          시행일자: 2026년 12월 14일 · 개인정보 보호 문의:{" "}
          <a href={`mailto:${contactEmail}`} className="underline">
            {contactEmail}
          </a>
        </p>
      </header>

      <div className="cm-panel p-6 sm:p-8 space-y-7 text-sm leading-7 text-[var(--ink)]">
        <section className="space-y-2">
          <h2 className="text-base font-bold">1. 수집하는 개인정보 항목 및 수집 방법</h2>
          <p className="text-[var(--sub)]">
            코스라운지은 개인정보보호법을 준수하며 서비스 제공에 필요한 최소한의 정보만 수집합니다.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>
              <strong>소셜 로그인(X · 카카오 · Google) 시 필수 항목:</strong> 소셜 계정 식별자,
              이메일 주소(제공 시), 프로필 이미지, 소셜 표시 이름(X 연동 시 X 핸들 포함)
            </li>
            <li>
              <strong>이용자 직접 입력 항목:</strong> 고유 아이디(<code className="text-xs">@handle</code>),
              닉네임, 활동 지역, 역할, 주력 장르, 연령대 구분(성인/미성년), 자기소개, 선택적
              외부 SNS·오픈채팅 링크, 업로드 사진·포트폴리오
            </li>
            <li>
              <strong>서비스 이용 과정 자동 생성 항목:</strong> 접속 IP(어뷰징 방지·속도 제한
              목적), 로그인 세션 쿠키, 신고 접수 내역, 1:1 채팅 메시지
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">2. 개인정보의 이용 목적</h2>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>회원 식별, 소셜 로그인 인증 및 고유 프로필(<code className="text-xs">/@handle</code>) 운영</li>
            <li>팀코 구인, 전문 작업자 연결, 1:1 매칭 채팅 및 매너온도 산정</li>
            <li>회원 전용 공개 범위 보호, 신고·차단 처리, 스팸·도용·부정 이용 방지</li>
            <li>서비스 안정성 모니터링, 장애 복구 및 이용자 문의 응대</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">3. 보유 기간 및 파기 절차</h2>
          <p className="text-[var(--sub)]">
            원칙적으로 회원 탈퇴 시 계정 정보, 프로필, 채팅, 북마크 및 업로드 데이터는 지체 없이
            파기합니다. 다만 부정이용·신고 분쟁 기록은 안전한 커뮤니티 운영을 위해 관련 법령이
            허용하는 범위 내에서 최대 1년간 분리 보관 후 영구 삭제하며, 전자적 파일은 복구
            불가능한 기술적 방법으로 파기합니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">
            4. 개인정보 처리 위탁 및 국외 이전 고지
          </h2>
          <p className="text-[var(--sub)]">
            안정적인 웹 호스팅, 데이터베이스 및 이미지 전송을 위해 아래 글로벌 클라우드 인프라를
            이용합니다.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm mt-2">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--ink)]">
                  <th className="py-2 pr-3 font-semibold">수탁사</th>
                  <th className="py-2 pr-3 font-semibold">위탁 업무</th>
                  <th className="py-2 font-semibold">리전 / 보관 기간</th>
                </tr>
              </thead>
              <tbody className="text-[var(--sub)] divide-y divide-[var(--line)]">
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">Supabase Inc.</td>
                  <td className="py-2 pr-3">회원 인증, PostgreSQL DB, 실시간 채팅, 스토리지</td>
                  <td className="py-2">한국(서울) 또는 지정 리전 / 탈퇴 시까지</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">Vercel Inc.</td>
                  <td className="py-2 pr-3">웹 애플리케이션 호스팅 및 CDN 전송</td>
                  <td className="py-2">글로벌 엣지(서울 icn1) / 요청 처리 시</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">Cloudflare Inc.</td>
                  <td className="py-2 pr-3">업로드 이미지 저장(R2) 및 보안 전송</td>
                  <td className="py-2">글로벌 분산 스토리지 / 삭제 시까지</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">5. 이용자의 권리와 행사 방법</h2>
          <p className="text-[var(--sub)]">
            이용자는 언제든지{" "}
            <Link href="/settings" className="underline text-[var(--accent)]">
              계정 설정
            </Link>{" "}
            페이지에서 프로필 공개 범위 변경, 차단 관리, 데이터 백업 및 회원 탈퇴(개인정보 즉시
            파기)를 직접 실행할 수 있으며, 열람·정정·삭제 요청은{" "}
            <a href={`mailto:${contactEmail}`} className="underline">
              {contactEmail}
            </a>
            로 접수하실 수 있습니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">6. 안전성 확보 조치 및 보호책임자</h2>
          <p className="text-[var(--sub)]">
            코스라운지은 전 구간 HTTPS/HSTS 암호화 통신, 데이터베이스 행 수준 보안(RLS)을 통한
            비공개 채팅·회원 전용 콘텐츠 격리, 업로드 파일 시그니처 검증 및 API 요청 속도 제한을
            적용합니다. 개인정보 보호 관련 문의 및 침해 신고는{" "}
            <a href={`mailto:${contactEmail}`} className="underline">
              {contactEmail}
            </a>
            (코스라운지 개인정보보호 담당자)로 연락해 주세요.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-[var(--sub)]">
        <Link href="/terms" className="underline hover:text-[var(--ink)]">
          서비스 이용약관 보기
        </Link>
        <span>·</span>
        <Link href="/guidelines" className="underline hover:text-[var(--ink)]">
          커뮤니티·안전 가이드라인 보기
        </Link>
      </div>
    </article>
  );
}
