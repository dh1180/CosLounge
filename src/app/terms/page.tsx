import Link from "next/link";
import { getContactEmail } from "@/lib/env";

export default function TermsPage() {
  const contactEmail = getContactEmail();

  return (
    <article className="max-w-3xl mx-auto py-8 space-y-6">
      <header className="border-b border-[var(--line)] pb-5 space-y-2">
        <p className="text-xs font-bold text-[var(--accent)] tracking-wide">
          TERMS OF SERVICE
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
          코스라운지(CosLounge) 서비스 이용약관
        </h1>
        <p className="text-sm text-[var(--sub)]">
          시행일자: 2026년 12월 14일 · 문의:{" "}
          <a href={`mailto:${contactEmail}`} className="underline">
            {contactEmail}
          </a>
        </p>
      </header>

      <div className="cm-panel p-6 sm:p-8 space-y-7 text-sm leading-7 text-[var(--ink)]">
        <section className="space-y-2">
          <h2 className="text-base font-bold">제1조 (목적)</h2>
          <p className="text-[var(--sub)]">
            본 약관은 코스라운지(이하 &ldquo;서비스&rdquo;)이 제공하는 국내 코스프레 팀코 구인,
            전문 작업자(메쿠사·사진사·가발 세팅·의상/소품 수주) 프로필 연결, 공식 행사 일정
            안내, 코스친소 및 커뮤니티 서비스의 이용 조건과 절차, 이용자와 운영자 간의 권리·의무
            및 책임 사항을 규정함을 목적으로 합니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">제2조 (회원가입 및 계정 관리)</h2>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>
              이용자는 X(트위터), 카카오, Google 등 소셜 로그인을 통해 만 14세 이상임을 확인하고
              본 약관 및 개인정보처리방침에 동의함으로써 회원가입을 신청합니다.
            </li>
            <li>
              회원은 타인의 명의를 도용하거나 허위 연령대(성인/미성년)를 기재해서는 안 되며,
              고유 아이디(<code className="text-xs">@handle</code>)와 계정의 관리 책임은 회원
              본인에게 있습니다.
            </li>
            <li>
              회원은 언제든지{" "}
              <Link href="/settings" className="underline text-[var(--accent)]">
                계정 설정
              </Link>
              에서 회원 탈퇴를 요청할 수 있습니다. 탈퇴 시 파일과 계정의 삭제 순서 및 신고 기록의
              처리 방법은 <Link href="/privacy" className="underline text-[var(--accent)]">개인정보처리방침</Link>에서 확인할 수 있습니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">
            제3조 (통신판매중개 비관여 및 당사자 간 직접 거래 원칙)
          </h2>
          <p className="text-[var(--sub)]">
            코스라운지는 코스어와 전문 작업자 또는 팀코 참여자 간의 만남과 소통을 지원하는 정보
            플랫폼입니다. 서비스 내에서 결제·에스크로·정산을 대행하거나 중개 수수료를 징수하지
            않으며, 모든 예약금·작업비 정산, 일정 조율, 대관비 분담, 환불 및 작업 결과물에 관한
            계약과 책임은 거래 당사자 간에 직접 귀속됩니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">제4조 (게시물의 저작권 및 초상권)</h2>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>
              회원이 업로드한 사진·포트폴리오·글의 저작권은 작성자 본인에게 귀속됩니다.
            </li>
            <li>
              회원은 본인이 촬영·제작했거나 촬영자·모델 등 권리자의 사전 동의를 얻은 이미지와
              텍스트만 등록해야 하며, 타인의 사진·SNS 게시물을 무단 복제하거나 사칭할 수 없습니다.
            </li>
            <li>
              회원은 게시글 및 프로필별 공개 범위(&lsquo;전체 공개&rsquo; 또는 &lsquo;회원만
              공개&rsquo;)를 직접 선택할 수 있으며, &lsquo;전체 공개&rsquo;로 설정한 콘텐츠에
              한해 검색엔진 노출 및 소셜 미리보기 카드 생성을 허락한 것으로 봅니다.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">제5조 (금지 행위 및 이용 제한)</h2>
          <p className="text-[var(--sub)]">
            다음 각 호에 해당하는 행위가 확인될 경우 운영자는 사전 통지 없이 게시물 삭제,
            계정 일시 정지 또는 영구 이용 제한 조치를 취할 수 있습니다.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[var(--sub)]">
            <li>악의적 노쇼, 금전 편취, 허위 단가·포트폴리오 사칭</li>
            <li>특정 이용자에 대한 비방, 허위 사실 유포, 신상 공개(박제), 성희롱·괴롭힘</li>
            <li>미성년자 보호 원칙 위반 또는 음란·불법 촬영물 유포</li>
            <li>자동화 도구를 이용한 무단 크롤링, 스팸·도배 및 시스템 장애 유발 행위</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">제6조 (매너온도 및 신고 처리)</h2>
          <p className="text-[var(--sub)]">
            매너온도와 매너 키워드 배지는 실제 매칭이 확정된 당사자 간 긍정 키워드 선택을 통해
            산정되는 참고 지표입니다. 노쇼·분쟁·사기 의심 등 부정적 사안은 공개 게시판 박제가
            아닌 비공개 신고 기능을 통해 접수해야 하며, 운영자는 접수 내용을 검토해 조치합니다.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold">제7조 (면책 및 준거법)</h2>
          <p className="text-[var(--sub)]">
            천재지변, 외부 클라우드·통신망 장애, 이용자 귀책 사유로 발생한 손해에 대해서는
            운영자의 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다. 본 약관은 대한민국
            법령에 따라 해석되며, 서비스 이용과 관련된 분쟁은 민사소송법상 관할 법원을 전속
            관할로 합니다.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-[var(--sub)]">
        <Link href="/privacy" className="underline hover:text-[var(--ink)]">
          개인정보처리방침 보기
        </Link>
        <span>·</span>
        <Link href="/guidelines" className="underline hover:text-[var(--ink)]">
          커뮤니티·안전 가이드라인 보기
        </Link>
      </div>
    </article>
  );
}
