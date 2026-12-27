"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { onboardingDestination, validateHandle } from "@/lib/security";
import { ActivityRole, CosUser, ROLE_OPTIONS, toggleActivityRole, ROLE_LABEL_MAP } from "@/lib/types";

const REGIONS = [
  "서울/수도권",
  "부산/경남",
  "대구/경북",
  "대전/충청",
  "광주/전라",
  "강원/제주",
];

function OnboardingInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, isHydrating, retrySnapshot, isLoggedIn } = useCosMeet();
  const destination = currentUser?.onboardingCompleted
    ? onboardingDestination(searchParams.get("next"), currentUser.handle)
    : null;
  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);
  if (destination || (!currentUser && isHydrating)) {
    return <p role="status" className="p-10 text-center text-sm">프로필을 확인하고 있어요.</p>;
  }
  if (!currentUser) {
    return (
      <div className="cm-panel p-8 text-center text-sm">
        {isLoggedIn ? (
          <button type="button" onClick={retrySnapshot}>프로필을 불러오지 못했어요. 다시 시도</button>
        ) : (
          <Link href="/login?next=/onboarding">로그인하고 프로필 설정하기</Link>
        )}
      </div>
    );
  }
  return <OnboardingForm key={currentUser.id} currentUser={currentUser} />;
}

function OnboardingForm({ currentUser }: { currentUser: CosUser }) {
  const { upsertPromoProfile, showToast } = useCosMeet();
  const handleRequest = useRef(0);

  const suggestedHandle = (() => {
    const rawHandle = currentUser?.handle ?? "";
    const isTemp = /^cos_[a-f0-9]{8,}$/i.test(rawHandle);
    if (isTemp && currentUser?.xHandle) {
      const fromX = currentUser.xHandle
        .replace(/^@+/, "")
        .replace(/[^a-zA-Z0-9_]/g, "")
        .slice(0, 20);
      if (fromX.length >= 3) return fromX;
    }
    return isTemp ? "" : rawHandle;
  })();

  const [handleDraft, setHandleDraft] = useState<string | null>(null);
  const handle = handleDraft ?? suggestedHandle;
  const setHandle = (next: string) => setHandleDraft(next);
  const [handleStatus, setHandleStatus] = useState<{
    checked: boolean;
    available: boolean;
    message?: string;
  }>({ checked: false, available: false });
  const [nicknameDraft, setNicknameDraft] = useState<string | null>(null);
  const nickname = nicknameDraft ?? (currentUser?.nickname ?? "");
  const setNickname = (next: string) => setNicknameDraft(next);
  const [roleDraft, setRoleDraft] = useState<ActivityRole[] | null>(null);
  const roles: ActivityRole[] = roleDraft ?? (currentUser?.roles.length ? currentUser.roles : ["cosplayer"]);
  const [genresText, setGenresText] = useState(currentUser.mainGenres.join(", "));
  const [region, setRegion] = useState("");
  const [ageGroup, setAgeGroup] = useState<"adult" | "minor" | "">("");
  const [isPublic, setIsPublic] = useState(false);
  const [bio, setBio] = useState(currentUser?.bio ?? "");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeAge, setAgreeAge] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const checkHandleAvailability = async () => {
    const request = ++handleRequest.current;
    const local = validateHandle(handle);
    if (!local.ok) {
      setHandleStatus({
        checked: true,
        available: false,
        message: local.reason,
      });
      return false;
    }

    try {
      const res = await fetch(
        `/api/auth/check-handle?handle=${encodeURIComponent(local.handle)}`
      );
      const data = await res.json();
      if (request !== handleRequest.current) return false;
      setHandle(local.handle);
      setHandleStatus({
        checked: true,
        available: Boolean(data.available),
        message: data.available
          ? `coslounge.com/@${local.handle} 주소를 사용할 수 있어요.`
          : data.reason || "사용할 수 없는 아이디입니다.",
      });
      return Boolean(data.available);
    } catch {
      if (request !== handleRequest.current) return false;
      setHandleStatus({
        checked: true,
        available: false,
        message: "중복 확인 중 오류가 발생했습니다.",
      });
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ageGroup || !region || submitting) return;
    if (!agreeTerms || !agreePrivacy || !agreeAge) {
      showToast("필수 약관 및 연령 확인에 모두 동의해 주세요.");
      return;
    }

    const ok = handleStatus.checked && handleStatus.available
      ? true
      : await checkHandleAvailability();
    if (!ok) return;

    const cleanHandle = validateHandle(handle).handle;
    const cleanNickname = nickname.trim();
    if (!cleanNickname) {
      showToast("활동 닉네임을 입력해 주세요.");
      return;
    }

    const mainGenres = genresText
      .split(/[,#/]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSubmitting(true);
    try {
      const result = await upsertPromoProfile({
        onboarding: true,
        handle: cleanHandle,
        nickname: cleanNickname,
        roles,
        mainGenres,
        region,
        ageGroup,
        playStyle: currentUser.tendency.playStyle,
        socialTags: currentUser.tendency.socialTags,
        headline: bio.trim(),
        bio: bio.trim(),
        visibility: isPublic ? "public" : "members_only",
      });
      if (!result.ok) {
        showToast(result.error || "프로필을 저장하지 못했습니다.");
        return;
      }
      showToast("코스라운지 프로필 설정이 완료되었습니다!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8">
      <div className="cm-panel p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 border-b border-[var(--line)] pb-5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
            <ShieldCheck className="w-4 h-4" />
            시작하기
          </span>
          <h1 className="text-2xl font-bold text-[var(--ink)] tracking-tight">
            나만의 코스라운지 프로필 만들기
          </h1>
          <p className="text-sm text-[var(--sub)]">
            고유 프로필 주소(<code className="text-xs">coslounge.com/@아이디</code>)와
            활동 정보를 설정하면 팀코 지원과 작업자 문의를 바로 시작할 수 있어요.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              고유 아이디 (@handle) *
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[var(--muted)]">
                  @
                </span>
                <input
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => {
                    handleRequest.current++;
                    setHandle(e.target.value);
                    setHandleStatus({ checked: false, available: false });
                  }}
                  placeholder="yuna_cos"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
                />
              </div>
              <button
                type="button"
                onClick={checkHandleAvailability}
                className="px-4 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--quiet)] hover:border-[var(--ink)] text-sm font-semibold text-[var(--ink)] shrink-0"
              >
                중복 확인
              </button>
            </div>
            {handleStatus.checked && handleStatus.message && (
              <p
                className={`mt-1.5 text-xs flex items-center gap-1 font-medium ${
                  handleStatus.available ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--accent)]"
                }`}
              >
                {handleStatus.available ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                {handleStatus.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                활동 닉네임 *
              </label>
              <input
                type="text"
                required
                maxLength={30}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="예: 유나"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                주 활동 지역 *
              </label>
              <select
                required
                aria-label="주 활동 지역"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              >
                <option value="" disabled>지역 선택</option>
                {REGIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              활동 역할 (복수 선택 가능)
            </label>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((role) => {
                const active = roles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRoleDraft(toggleActivityRole(roles, role))}
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--wash)] text-[var(--accent)]"
                        : "border-[var(--line)] bg-[var(--surface)] text-[var(--sub)]"
                    }`}
                  >
                    {ROLE_LABEL_MAP[role]}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-[var(--muted)]">구경만 한다면 구경러 하나만 선택하면 돼요.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                주력 장르 (쉼표로 구분)
              </label>
              <input
                type="text"
                value={genresText}
                onChange={(e) => setGenresText(e.target.value)}
                placeholder="원신, 명조, 하이큐"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
                연령대 표기 (안전 매칭용)
              </label>
              <select
                required
                aria-label="연령대"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value as "adult" | "minor")}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              >
                <option value="" disabled>연령대 선택</option>
                <option value="adult">성인</option>
                <option value="minor">미성년자</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              한 줄 소개
            </label>
            <textarea
              rows={2}
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="선호 장르, 촬영 스타일, 팀코 성향 등을 간단히 적어주세요."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)]"
            />
            <span>
              [선택] 코스친소와 프로필을 비회원과 검색엔진에도 공개합니다.
              <span className="block text-xs text-[var(--sub)] mt-1">
                선택하지 않으면 로그인한 회원에게만 프로필이 표시돼요. 설정에서 언제든 변경할 수 있어요.
              </span>
            </span>
          </label>

          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 space-y-2.5 text-sm">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeAge}
                onChange={(e) => setAgreeAge(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span className="text-[var(--ink)]">
                <strong>[필수]</strong> 본인은 만 14세 이상입니다.
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span className="text-[var(--ink)]">
                <strong>[필수]</strong>{" "}
                <Link href="/terms" target="_blank" className="underline text-[var(--accent)]">
                  서비스 이용약관
                </Link>{" "}
                및{" "}
                <Link href="/guidelines" target="_blank" className="underline text-[var(--accent)]">
                  안전 가이드라인
                </Link>
                에 동의합니다.
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreePrivacy}
                onChange={(e) => setAgreePrivacy(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span className="text-[var(--ink)]">
                <strong>[필수]</strong>{" "}
                <Link href="/privacy" target="_blank" className="underline text-[var(--accent)]">
                  개인정보처리방침
                </Link>
                에 동의합니다.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white text-sm font-bold transition-colors"
          >
            {submitting ? "저장 중..." : "프로필 설정 완료하고 시작하기"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-[var(--sub)]">
          프로필 설정 화면을 불러오는 중...
        </div>
      }
    >
      <OnboardingInner />
    </Suspense>
  );
}
