"use client";

import { Modal } from "@/components/Modal";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Save,
  X,
} from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";
import { validateHandle } from "@/lib/security";
import {
  CosUser,
  ActivityRole,
  ROLE_OPTIONS,
  toggleActivityRole,
  ROLE_LABEL_MAP,
  UserTendency,
  VisibilityMode,
} from "@/lib/types";

const REGIONS = [
  "서울/수도권",
  "부산/경남",
  "대구/경북",
  "대전/충청",
  "광주/전라",
  "강원/제주",
];

const PLAY_STYLES: UserTendency["playStyle"][] = [
  "즐코 위주",
  "즐코·퀄코 밸런스",
  "퀄코·싱크 중심",
];

export function EditProfileModal({
  user,
  onClose,
}: {
  user: CosUser;
  onClose: () => void;
}) {
  const router = useRouter();
  const { updateMyProfile, linkXIdentity } = useCosMeet();

  const [handle, setHandle] = useState(user.handle);
  const handleRequest = React.useRef(0);
  const [handleStatus, setHandleStatus] = useState<{
    checked: boolean;
    available: boolean;
    message?: string;
  }>({ checked: true, available: true });
  const [nickname, setNickname] = useState(user.nickname);
  const [region, setRegion] = useState(user.region || "서울/수도권");
  const [ageGroup, setAgeGroup] = useState<"adult" | "minor">(user.ageGroup);
  const [roles, setRoles] = useState<ActivityRole[]>(
    user.roles.length > 0 ? user.roles : ["cosplayer"]
  );
  const [genresText, setGenresText] = useState(user.mainGenres.join(", "));
  const [bio, setBio] = useState(user.bio);
  const [xHandle, setXHandle] = useState(user.xHandle || "");
  const [instaHandle, setInstaHandle] = useState(user.instaHandle || "");
  const [openChatUrl, setOpenChatUrl] = useState(user.openChatUrl || "");
  const [visibilityChoice, setVisibility] = useState<VisibilityMode | null>(null);
  const visibility = visibilityChoice ?? user.visibility;

  // Tendency
  const [playStyle, setPlayStyle] = useState<UserTendency["playStyle"]>(
    user.tendency.playStyle || "즐코·퀄코 밸런스"
  );
  // Older cards stored a copy of the bio as their default headline. Keep it in sync on edits.
  const [headline, setHeadline] = useState(user.tendency.headline === user.bio ? "" : user.tendency.headline || "");
  const [socialTagsText, setSocialTagsText] = useState(
    user.tendency.socialTags.join(", ")
  );
  const [avoidNotes, setAvoidNotes] = useState(user.tendency.avoidNotes || "");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChanged =
    handle.trim().replace(/^@+/, "").toLowerCase() !==
    user.handle.toLowerCase();

  const checkHandle = async () => {
    const request = ++handleRequest.current;
    const clean = handle.trim().replace(/^@+/, "");
    if (clean.toLowerCase() === user.handle.toLowerCase()) {
      setHandle(user.handle);
      setHandleStatus({
        checked: true,
        available: true,
        message: "현재 사용 중인 아이디입니다.",
      });
      return true;
    }

    const local = validateHandle(clean);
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
          : data.reason || "이미 사용 중인 아이디입니다.",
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
    setErrorMsg(null);

    if (handleChanged) {
      const ok =
        handleStatus.checked && handleStatus.available
          ? true
          : await checkHandle();
      if (!ok) return;
    }

    const mainGenres = genresText
      .split(/[,#/]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 10);

    const socialTags = socialTagsText
      .split(/[,#/]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSaving(true);
    try {
      const res = await updateMyProfile({
        handle: handle.trim().replace(/^@+/, ""),
        nickname: nickname.trim(),
        bio: bio.trim(),
        region,
        roles,
        mainGenres: mainGenres.length > 0 ? mainGenres : ["자유 장르"],
        ageGroup,
        xHandle: xHandle.trim() || undefined,
        instaHandle: instaHandle.trim() || undefined,
        openChatUrl: openChatUrl.trim() || undefined,
        visibility,
        tendency: {
          playStyle,
          headline: headline.trim() || bio.trim(),
          socialTags,
          avoidNotes: avoidNotes.trim(),
        },
      });

      if (!res.ok) {
        setErrorMsg(res.error || "프로필 수정에 실패했습니다.");
        return;
      }

      onClose();
      if (res.handle && res.handle !== user.handle) {
        router.replace(`/@${res.handle}`);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal label="프로필 수정"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClose={() => { if (!saving) onClose(); }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--line)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--ink)]">프로필 수정</h3>
            <p className="text-xs text-[var(--sub)] mt-0.5">
              기본 정보, SNS 링크, 코스친소 성향표를 한 번에 수정할 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--accent)]/30 bg-[var(--wash)] px-4 py-3 text-xs sm:text-sm text-[var(--accent)] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Basic identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                활동 닉네임 *
              </label>
              <input
                type="text"
                required
                maxLength={30}
                aria-label="활동 닉네임"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                고유 아이디 (@handle) *
              </label>
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--muted)]">
                    @
                  </span>
                  <input
                    type="text"
                    required
                    aria-label="고유 아이디"
                    value={handle}
                    onChange={(e) => {
                      handleRequest.current++;
                      setHandle(e.target.value);
                      setHandleStatus({ checked: false, available: false });
                    }}
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
                  />
                </div>
                {handleChanged && (
                  <button
                    type="button"
                    onClick={checkHandle}
                    className="px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--quiet)] hover:border-[var(--ink)] text-xs font-semibold shrink-0"
                  >
                    중복 확인
                  </button>
                )}
              </div>
              {handleStatus.checked && handleStatus.message && (
                <p
                  className={`mt-1 text-[11px] flex items-center gap-1 font-medium ${
                    handleStatus.available
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-[var(--accent)]"
                  }`}
                >
                  {handleStatus.available ? (
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3 h-3 shrink-0" />
                  )}
                  {handleStatus.message}
                </p>
              )}
            </div>
          </div>

          {/* Roles */}
          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
              활동 역할 (복수 선택)
            </label>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((role) => {
                const active = roles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRoles((prev) => toggleActivityRole(prev, role))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                주 활동 지역
              </label>
              <select
                aria-label="활동 지역"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                연령대 표기
              </label>
              <select
                aria-label="연령대"
                value={ageGroup}
                onChange={(e) =>
                  setAgeGroup(e.target.value as "adult" | "minor")
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              >
                <option value="adult">성인</option>
                <option value="minor">학생 (미성년자)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                공개 범위
              </label>
              <select
                value={visibility}
                aria-label="프로필 공개 범위"
                onChange={(e) => setVisibility(e.target.value as VisibilityMode)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              >
                <option value="public">전체 공개</option>
                <option value="members_only">회원만 공개</option>
              </select>
              <p className="mt-1.5 text-xs text-[var(--sub)]">
                {visibility === "public"
                  ? "비회원도 코스친소 목록과 프로필을 볼 수 있어요."
                  : "로그인한 회원에게만 코스친소와 프로필이 보여요."}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
              주력 장르 (쉼표로 구분)
            </label>
            <input
              type="text"
              aria-label="주력 장르"
              value={genresText}
              onChange={(e) => setGenresText(e.target.value)}
              placeholder="예: 원신, 붕괴: 스타레일, 명조"
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
              자기소개 (Bio)
            </label>
            <textarea
              rows={2}
              maxLength={200}
              aria-label="자기소개"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="활동 스타일, 선호 촬영, 한 줄 소개를 입력해 주세요."
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
            />
          </div>

          {/* SNS & Contact Links */}
          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--ink)]">
                SNS · 외부 연락처 링크
              </span>
              {!user.xVerified && (
                <button
                  type="button"
                  onClick={() => void linkXIdentity(`/@${user.handle}`)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#141418] dark:bg-white dark:text-[#141418] text-white text-[11px] font-semibold"
                >
                  <Link2 className="w-3 h-3" />
                  X 실계정 인증 받기
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                  X (트위터) 계정 {user.xVerified && "(인증됨)"}
                </label>
                <input
                  type="text"
                  disabled={user.xVerified}
                  aria-label="X 아이디"
                  value={xHandle}
                  onChange={(e) => setXHandle(e.target.value)}
                  placeholder="@my_x_handle 또는 링크"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm disabled:opacity-65"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                  Instagram 계정
                </label>
                <input
                  type="text"
                  aria-label="인스타그램 아이디"
                  value={instaHandle}
                  onChange={(e) => setInstaHandle(e.target.value)}
                  placeholder="@my_insta 또는 링크"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                카카오톡 오픈채팅 링크
              </label>
              <input
                type="url"
                aria-label="오픈채팅 링크"
                value={openChatUrl}
                onChange={(e) => setOpenChatUrl(e.target.value)}
                placeholder="https://open.kakao.com/o/..."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          {/* Cosplay Tendency */}
          <div className="rounded-xl bg-[var(--quiet)] border border-[var(--line)] p-4 space-y-3">
            <span className="text-xs font-bold text-[var(--ink)] block">
              코스친소 성향표
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                  추구 스타일
                </label>
                <select
                  disabled={roles.includes("spectator")}
                  value={roles.includes("spectator") ? "관람 위주" : playStyle}
                  onChange={(e) =>
                    setPlayStyle(e.target.value as UserTendency["playStyle"])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
                >
                  {roles.includes("spectator") && <option>관람 위주</option>}
                  {PLAY_STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                  교류 키워드 (쉼표로 구분)
                </label>
                <input
                  type="text"
                  aria-label="교류 태그"
                  value={socialTagsText}
                  onChange={(e) => setSocialTagsText(e.target.value)}
                  placeholder="행사 팀코 환영, 스튜디오 촬영, 맞팔 환영"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                코스친소 한 줄 소개
              </label>
              <input
                type="text"
                maxLength={120}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                aria-label="코스친소 한 줄 소개"
                placeholder="비워 두면 자기소개가 코스친소에 표시돼요."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
              {!headline.trim() && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {["행사에서 만나면 인사해요!", "같이 트윈 할 분 찾아요!", "구경러예요. 좋아하는 작품 얘기해요!"].map(line => (
                    <button key={line} type="button" onClick={() => setHeadline(line)}
                      className="rounded-lg bg-[var(--wash)] px-2.5 py-2 text-xs font-medium text-[var(--accent)]">
                      {line}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--sub)] mb-1">
                참고 · 주의 안내
              </label>
              <textarea
                rows={2}
                maxLength={300}
                aria-label="주의 사항"
                value={avoidNotes}
                onChange={(e) => setAvoidNotes(e.target.value)}
                placeholder="지뢰 요소, 촬영 에티켓, 연락 가능 시간 등을 적어주세요."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-[var(--line-strong)] text-sm font-semibold"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "저장 중..." : "변경 사항 저장"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
