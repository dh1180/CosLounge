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
          최종 수정일 2026년 12월 19일 · 개인정보 보호 문의{" "}
          <a href={`mailto:${contactEmail}`} className="underline">
            {contactEmail}
          </a>
        </p>
      </header>

      <div className="cm-panel p-6 sm:p-8 space-y-7 text-sm leading-7 text-[var(--ink)]">
        <section className="space-y-2">
          <h2 className="text-base font-bold">1. 수집하는 개인정보 항목 및 수집 방법</h2>
          <p className="text-[var(--sub)]">
            코스라운지는 가입 방법과 사용하는 기능에 따라 다음 정보를 처리합니다.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>
              <strong>이메일 가입과 로그인</strong> 시 이메일 주소와 비밀번호를 Supabase Auth로
              전송합니다. 가입 인증과 비밀번호 재설정 링크는 입력한 이메일로 발송합니다.
            </li>
            <li>
              <strong>소셜 로그인과 연동</strong> 시 X·카카오·Google에서 제공하는 계정 식별자,
              이메일 주소, 프로필 이미지, 표시 이름과 X 핸들을 처리합니다. 제공 항목은
              선택한 서비스와 동의 범위에 따라 달라집니다.
            </li>
            <li>
              <strong>직접 입력하는 정보</strong>에는 고유 아이디(<code className="text-xs">@handle</code>),
              닉네임, 활동 지역, 역할, 주력 장르, 연령대 구분(성인/미성년), 자기소개, 선택적
              외부 SNS·오픈채팅 링크, 업로드 사진·포트폴리오, 게시글·댓글과 채팅 내용이 있습니다.
            </li>
            <li>
              서비스 이용 중에는 접속 IP, 로그인 세션 쿠키, 약관 동의 시각, 보관함·차단 목록,
              신고 대상과 사유, 신고 내용 및 처리 기록을 다룹니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">2. 개인정보의 이용 목적</h2>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>회원 식별, 이메일·소셜 로그인 인증 및 고유 프로필(<code className="text-xs">/@handle</code>) 운영</li>
            <li>팀코 구인, 전문 작업자 연결, 1:1 매칭 채팅 및 매너온도 산정</li>
            <li>회원 전용 공개 범위 보호, 신고·차단 처리, 스팸·도용·부정 이용 방지</li>
            <li>서비스 안정성 모니터링, 장애 복구 및 이용자 문의 응대</li>
            <li>사이트 이용 통계 분석 및 광고 표시</li>
          </ul>
          <p className="text-[var(--sub)]">
            가입 설정을 마치기 전에는 프로필을 공개하지 않습니다. 처음에는 회원에게만 공개되며,
            전체 공개를 선택하면 비회원도 프로필을 볼 수 있고 검색 결과나 공유 미리보기에 표시될 수 있습니다.
            게시글의 공개 범위는 프로필과 별도로 적용됩니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">3. 보유 기간 및 파기 절차</h2>
          <p className="text-[var(--sub)]">
            계정 정보는 회원으로 이용하는 동안 보관합니다. 탈퇴 요청 시 업로드 파일을 먼저 삭제하고
            저장소에 남은 파일이 없는지 확인한 뒤 계정과 연결된 프로필·포트폴리오·채팅·보관함
            데이터를 삭제합니다. 도중에 실패하면 탈퇴를 다시 요청할 수 있습니다. 이미 삭제한
            파일은 복구할 수 없습니다.
          </p>
          <p className="text-[var(--sub)]">
            신고 기록은 탈퇴 시 신고자 계정과의 연결을 해제하며, 신고 대상 및 내용은 신고 처리와
            분쟁 대응을 위해 남을 수 있습니다. 외부 서비스에 저장된 검색 결과, 공유 미리보기와
            캐시 사본은 해당 서비스가 갱신할 때까지 표시될 수 있습니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">
            4. 개인정보 처리 위탁 및 국외 이전 고지
          </h2>
          <p className="text-[var(--sub)]">
            사이트를 이용할 때 인터넷을 통해 다음 서비스로 정보가 전송됩니다.
            회원 인증과 데이터 저장에는 일본 도쿄의 Supabase 프로젝트를 사용합니다.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm mt-2">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--ink)]">
                  <th className="py-2 pr-3 font-semibold">서비스</th>
                  <th className="py-2 pr-3 font-semibold">이용 목적</th>
                  <th className="py-2 font-semibold">처리 정보</th>
                </tr>
              </thead>
              <tbody className="text-[var(--sub)] divide-y divide-[var(--line)]">
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">Supabase Inc.</td>
                  <td className="py-2 pr-3">회원 인증, 데이터 저장, 실시간 채팅 및 파일 보관</td>
                  <td className="py-2">회원 인증 정보, 프로필, 게시글, 채팅, 신고, 업로드 파일 등 서비스 데이터</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">Railway</td>
                  <td className="py-2 pr-3">웹 호스팅과 서버 요청 처리</td>
                  <td className="py-2">접속 IP, 요청 주소, 브라우저 정보, 쿠키 및 서버로 전송한 데이터</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">Google</td>
                  <td className="py-2 pr-3">Analytics 이용 통계, Tag Manager 태그 관리, AdSense 광고</td>
                  <td className="py-2">접속한 페이지와 유입 경로, 기기·브라우저 정보, 접속 IP, 쿠키 등 식별 정보</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-medium text-[var(--ink)]">jsDelivr</td>
                  <td className="py-2 pr-3">웹 글꼴 전송</td>
                  <td className="py-2">글꼴 요청 시 접속 IP, 브라우저 정보와 요청 주소</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[var(--sub)]">
            통계와 광고용 스크립트는 페이지를 열 때 불러오며, 브라우저 설정과 광고 제공 여부에
            따라 쿠키 사용과 전송 항목이 달라질 수 있습니다. 브라우저의 개인정보 설정에서
            쿠키를 차단하거나 삭제할 수 있습니다. 로그인용 쿠키까지 차단하면 로그인이 제한됩니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">5. 이용자의 권리와 행사 방법</h2>
          <p className="text-[var(--sub)]">
            이용자는 언제든지{" "}
            <Link href="/settings" className="underline text-[var(--accent)]">
              계정 설정
            </Link>{" "}
            페이지에서 프로필 공개 범위를 변경하고, 차단 목록을 관리하고, 프로필 일부와 보관함·차단
            목록을 내려받거나 탈퇴할 수 있습니다. 열람·정정·삭제 요청은{" "}
            <a href={`mailto:${contactEmail}`} className="underline">
              {contactEmail}
            </a>
            로 접수하실 수 있습니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">6. 안전성 확보 조치 및 보호책임자</h2>
          <p className="text-[var(--sub)]">
            코스라운지는 데이터베이스 접근 권한 관리, 업로드 이미지 형식 확인과 일부 API 요청 횟수 제한을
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
