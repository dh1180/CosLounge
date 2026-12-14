import Link from "next/link";
import { ShieldCheck } from "lucide-react";

const RULES = [
  {
    title: "1. 성인 · 미성년자 안전 분리 원칙",
    items: [
      "프로필 가입 시 본인의 연령대(성인 / 학생)를 정확히 선택해야 합니다.",
      "'성인 한정'으로 설정된 팀코·스튜디오 촬영에는 미성년자가 지원할 수 없으며, 성인 이용자가 미성년자에게 부적절한 노출 촬영이나 심야 단독 만남을 요구하는 행위는 즉시 영구 제재 대상입니다.",
      "미성년자 이용자의 팀코 및 촬영은 공개 행사장 또는 보호자 동의가 가능한 안전한 시간·장소에서 진행하는 것을 권장합니다.",
    ],
  },
  {
    title: "2. 초상권 · 저작권 존중 및 무단 도용 금지",
    items: [
      "본인이 직접 참여하거나 촬영·제작한 작업물만 프로필과 커뮤니티에 게시해 주세요.",
      "타인과 함께 찍은 팀코·트윈 사진은 동행한 코스어와 사진사의 사전 동의를 얻은 뒤 업로드해 주세요.",
      "타인의 SNS 사진이나 작업자 포트폴리오를 무단 도용·사칭할 경우 즉시 삭제 및 계정 정지 처리됩니다.",
    ],
  },
  {
    title: "3. 공개 저격(박제) · 사이버불링 금지",
    items: [
      "코스라운지은 특정인의 실명·얼굴·대화 캡처를 공개 게시판에 올려 비방하는 박제 문화를 허용하지 않습니다.",
      "매너 후기는 실제 매칭이 확정된 당사자 간 긍정 키워드로만 집계되며, 노쇼·금전 분쟁·불쾌한 언행은 게시물 우측의 비공개 [신고] 기능과 [차단] 기능을 이용해 주세요.",
    ],
  },
  {
    title: "4. 안전한 작업자 예약 및 팀코 약속 수칙",
    items: [
      "메쿠사·사진사·가발·수주 예약 전 단가표, 수정 횟수, 취소·환불 기준, 납품 일정을 1:1 채팅에 명확히 남겨 두세요.",
      "팀코 참여 시 대관비·소품비 분담 조건과 행사장 반입 규격(무기 길이·재질 등)을 미리 합의하고, 부득이한 일정 변경 시 최소 3일 전 공유하는 매너를 지켜주세요.",
    ],
  },
];

export default function GuidelinesPage() {
  return (
    <article className="max-w-3xl mx-auto py-8 space-y-6">
      <header className="border-b border-[var(--line)] pb-5 space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
          <ShieldCheck className="w-4 h-4" />
          COMMUNITY SAFETY
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
          커뮤니티 · 안전 · 청소년 보호 가이드라인
        </h1>
        <p className="text-sm text-[var(--sub)]">
          모든 코스어와 사진사·작업자가 안심하고 활동할 수 있는 코스라운지의 약속입니다.
        </p>
      </header>

      <div className="space-y-4">
        {RULES.map((rule) => (
          <section key={rule.title} className="cm-panel p-6 space-y-2.5">
            <h2 className="text-base font-bold text-[var(--ink)]">
              {rule.title}
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm leading-6 text-[var(--sub)]">
              {rule.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-[var(--sub)]">
        <Link href="/terms" className="underline hover:text-[var(--ink)]">
          서비스 이용약관
        </Link>
        <span>·</span>
        <Link href="/privacy" className="underline hover:text-[var(--ink)]">
          개인정보처리방침
        </Link>
        <span>·</span>
        <Link href="/settings" className="underline hover:text-[var(--ink)]">
          차단 및 계정 설정
        </Link>
      </div>
    </article>
  );
}
