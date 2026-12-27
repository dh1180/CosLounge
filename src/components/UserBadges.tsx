"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Flame, Flag, Lock, X } from "lucide-react";
import { CosUser } from "@/lib/types";
import { buildXProfileUrl, upgradeAvatarUrl } from "@/lib/security";
import { useCosMeet } from "@/context/CosMeetContext";
import { Modal } from "@/components/Modal";

const AVATAR_TONES = [
  "bg-[var(--wash)] text-[var(--accent)]",
  "bg-[var(--quiet)] text-[var(--ink)]",
  "bg-[#f5ecf1] text-[#7a1e47] dark:bg-[#2a1a23] dark:text-[#f5a8c8]",
];

type ProfileImageProps = {
  src?: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  decoding?: "async" | "sync" | "auto";
  fallback: React.ReactNode;
};

// Remount the error state when a new photo replaces an unavailable one.
export function ProfileImage(props: ProfileImageProps) {
  return props.src ? <LoadableImage key={props.src} {...props} /> : props.fallback;
}

function LoadableImage({ fallback, alt, ...props }: ProfileImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={alt}
      referrerPolicy="no-referrer"
      ref={(node) => {
        // A cached failure may precede hydration.
        if (node?.complete && !node.naturalWidth) setFailed(true);
      }}
      onError={() => setFailed(true)}
    />
  );
}

export function UserAvatar({
  nickname,
  avatarUrl,
  size = "md",
}: {
  nickname: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const code = nickname.charCodeAt(0) || 0;
  const tone = AVATAR_TONES[code % AVATAR_TONES.length];
  const dims =
    size === "lg"
      ? "w-14 h-14 text-lg"
      : size === "sm"
      ? "w-7 h-7 text-xs"
      : "w-9 h-9 text-sm";

  const resolvedAvatar = upgradeAvatarUrl(avatarUrl);

  return (
    <span
      className={`${dims} ${tone} rounded-full overflow-hidden inline-flex items-center justify-center font-bold shrink-0 ring-1 ring-black/5 dark:ring-white/10`}
    >
      <ProfileImage
        src={resolvedAvatar}
        alt={nickname}
        className="w-full h-full object-cover"
        fallback={<span aria-label={nickname}>{Array.from(nickname.trim())[0] ?? "?"}</span>}
      />
    </span>
  );
}

export function MannerTempPill({ temp }: { temp: number }) {
  return (
    <span
      className="tnum inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)] shrink-0"
      title="매칭 확정 후 받은 키워드 매너 후기로 산정된 매너온도"
    >
      <Flame className="w-3 h-3 text-[var(--accent)]" />
      {temp.toFixed(1)}°C
    </span>
  );
}

export function XVerifiedBadge({
  handle,
  nestedInLink = false,
}: {
  handle?: string;
  nestedInLink?: boolean;
}) {
  const xUrl = buildXProfileUrl(handle);

  if (xUrl && !nestedInLink) {
    return (
      <a
        href={xUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] hover:bg-[var(--wash)] text-[var(--sub)] hover:text-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold shrink-0 transition-colors"
        title={`X 프로필 열기 (${handle})`}
      >
        <CheckCircle2 className="w-3 h-3 text-[var(--ink)]" />
        <span>X 인증</span>
        <ExternalLink className="w-2.5 h-2.5 opacity-75" />
      </a>
    );
  }

  if (xUrl && nestedInLink) {
    const openProfile = (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      window.open(xUrl, "_blank", "noopener,noreferrer");
    };
    return (
      <span
        role="link"
        tabIndex={0}
        onClick={openProfile}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") openProfile(e);
        }}
        className="inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] hover:bg-[var(--wash)] text-[var(--sub)] hover:text-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
        title={`X 프로필 열기 (${handle})`}
      >
        <CheckCircle2 className="w-3 h-3 text-[var(--ink)]" />
        <span>X 인증</span>
        <ExternalLink className="w-2.5 h-2.5 opacity-75" />
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-[var(--quiet)] text-[var(--sub)] px-1.5 py-0.5 text-[11px] font-semibold shrink-0"
      title={handle ? `X 실계정 연동됨 (${handle})` : "X 실계정 연동됨"}
    >
      <CheckCircle2 className="w-3 h-3 text-[var(--ink)]" />
      X 인증
    </span>
  );
}

export function UserInlineCard({
  user,
  showAge = true,
}: {
  user: CosUser;
  showAge?: boolean;
}) {
  return (
    <Link
      href={`/@${user.handle}`}
      className="inline-flex items-center gap-2.5 group min-w-0"
    >
      <UserAvatar nickname={user.nickname} avatarUrl={user.avatarUrl} size="md" />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-sm text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors truncate">
            {user.nickname}
          </span>
          <span className="text-xs text-[var(--muted)]">@{user.handle}</span>
          {user.xVerified && (
            <XVerifiedBadge handle={user.xHandle} nestedInLink />
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <MannerTempPill temp={user.mannerTemp} />
          {showAge && (
            <span className="text-xs text-[var(--sub)]">
              {user.ageGroup === "adult" ? "성인" : "학생(미성년)"}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function MembersOnlyLockCard({
  label = "로그인한 회원에게만 공개된 콘텐츠입니다",
  description = "작성자가 비회원 열람을 제한한 콘텐츠입니다.",
}: {
  label?: string;
  description?: string;
}) {
  const { setLoginModalOpen } = useCosMeet();
  return (
    <div className="cm-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--quiet)] text-[var(--sub)] flex items-center justify-center shrink-0">
          <Lock className="w-4 h-4" />
        </div>
        <div>
          <p className="font-semibold text-sm text-[var(--ink)]">{label}</p>
          <p className="text-[13px] text-[var(--sub)] mt-0.5">
            {description}
          </p>
        </div>
      </div>
      <button
        onClick={() => setLoginModalOpen(true)}
        className="px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] hover:opacity-90 text-[13px] font-semibold shrink-0 transition-opacity"
      >
        로그인하고 보기
      </button>
    </div>
  );
}

const REPORT_REASONS = [
  { value: "noshow_fraud", label: "노쇼 · 금전 사기 의심" },
  { value: "impersonation", label: "타인 사진·계정 사칭 및 도용" },
  { value: "harassment", label: "비방 · 괴롭힘 · 공개 박제" },
  { value: "nsfw_minor", label: "음란물 · 청소년 보호 원칙 위반" },
  { value: "spam", label: "스팸 · 도배 · 상업성 광고" },
  { value: "other", label: "기타 운영 정책 위반" },
] as const;

export function ReportButton({
  targetLabel,
  targetType = "other",
  targetId,
  targetHandle,
}: {
  targetLabel: string;
  targetType?: "team" | "pro" | "user" | "community" | "chat" | "other";
  targetId?: string;
  targetHandle?: string;
}) {
  const { showToast, blockUser } = useCosMeet();
  const [open, setOpen] = useState(false);
  const [reason, setReason] =
    useState<(typeof REPORT_REASONS)[number]["value"]>("noshow_fraud");
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId,
          targetLabel,
          reason,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "신고 접수에 실패했습니다.");
        return;
      }
      const requestedBlock = alsoBlock && Boolean(targetHandle);
      const blocked = alsoBlock && targetHandle && await blockUser(targetHandle);
      setOpen(false);
      setDetails("");
      setAlsoBlock(false);
      showToast(
        requestedBlock
          ? blocked
            ? "신고를 비공개로 접수하고 사용자를 차단했어요."
            : "신고는 접수됐지만 사용자를 차단하지 못했어요."
          : `'${targetLabel}' 신고가 비공개 접수되었습니다. 운영팀이 검토 후 조치합니다.`
      );
    } catch {
      showToast("네트워크 오류로 신고를 접수하지 못했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
      >
        <Flag className="w-3.5 h-3.5" />
        신고
      </button>

      {open && (
        <Modal label="비공개 신고 접수"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClose={() => { if (!submitting) setOpen(false); }}
        >
          <div
            className="w-full max-w-md max-h-[91dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">
                  비공개 신고 접수
                </h3>
                <p className="text-xs text-[var(--sub)] mt-0.5 line-clamp-1">
                  대상: {targetLabel}
                </p>
              </div>
              <button
                type="button"
                aria-label="닫기"
                disabled={submitting}
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-[var(--ink)] mb-1">
                  신고 사유 선택
                </legend>
                {REPORT_REASONS.map((item) => (
                  <label
                    key={item.value}
                    className="flex items-center gap-2 text-xs sm:text-sm text-[var(--ink)] cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={item.value}
                      checked={reason === item.value}
                      onChange={() => setReason(item.value)}
                      className="accent-[var(--accent)]"
                    />
                    {item.label}
                  </label>
                ))}
              </fieldset>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                  상세 내용 (선택)
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="발생 일시나 확인이 필요한 정황을 적어주시면 빠르게 검토합니다."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-xs sm:text-sm"
                />
              </div>

              {targetHandle && (
                <label className="flex items-center gap-2 text-xs text-[var(--sub)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoBlock}
                    onChange={(e) => setAlsoBlock(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  @{targetHandle} 계정도 함께 차단하기
                </label>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={submitting}
                  className="px-3.5 py-2 rounded-xl border border-[var(--line-strong)] text-xs font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {submitting ? "접수 중..." : "신고 접수하기"}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </>
  );
}
