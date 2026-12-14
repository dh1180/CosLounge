import Link from "next/link";
import { Calendar, Home, Sparkles, Users } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto py-16 px-4">
      <div className="cm-panel p-8 sm:p-10 text-center space-y-6">
        <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold tracking-wider">
          404 NOT FOUND
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
            요청하신 페이지를 찾을 수 없어요
          </h1>
          <p className="text-sm text-[var(--sub)] leading-relaxed">
            주소가 변경되었거나 삭제된 팀코·프로필일 수 있습니다.
            <br className="hidden sm:inline" /> 아래 주요 메뉴에서 원하시는 코스프레 정보를 바로 확인해 보세요.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-left">
          <Link
            href="/"
            className="flex items-center gap-3 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] transition-colors"
          >
            <Home className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">홈으로 이동</div>
              <div className="text-xs text-[var(--sub)]">코스라운지 메인 대시보드</div>
            </div>
          </Link>

          <Link
            href="/team"
            className="flex items-center gap-3 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] transition-colors"
          >
            <Users className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">팀코 구인 보드</div>
              <div className="text-xs text-[var(--sub)]">작품·캐릭터 공석별 모집글</div>
            </div>
          </Link>

          <Link
            href="/events"
            className="flex items-center gap-3 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] transition-colors"
          >
            <Calendar className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">공식 행사 일정</div>
              <div className="text-xs text-[var(--sub)]">서코 · 일페 · 부코 · AGF</div>
            </div>
          </Link>

          <Link
            href="/pro/makeup"
            className="flex items-center gap-3 p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">메쿠사 · 작업자 찾기</div>
              <div className="text-xs text-[var(--sub)]">메이크업 · 사진 · 가발 · 수주</div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
