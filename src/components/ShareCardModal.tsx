"use client";

import React from "react";
import { Modal } from "@/components/Modal";
import { Copy, Download, Share2, X } from "lucide-react";
import { CosEvent, TeamPost } from "@/lib/types";
import { useCosMeet } from "@/context/CosMeetContext";

export function ShareCardModal({
  post,
  event,
  onClose,
}: {
  post: TeamPost;
  event?: CosEvent;
  onClose: () => void;
}) {
  const { showToast } = useCosMeet();
  const openCount = post.slots.filter((s) => s.status === "open").length;

  const handleCopyTweetText = async () => {
    const openChars = post.slots
      .filter((s) => s.status === "open")
      .map((s) => s.characterName)
      .join(", ");
    const shareUrl = `${window.location.origin}/team/${post.id}`;
    const text = `[코스라운지 팀코 모집] ${post.genre} — ${post.title}\n일정: ${
      event ? event.shortName : post.targetDate
    } · ${post.region}\n남은 공석(${openCount}자리): ${
      openChars || "전원 모집 완료"
    }\n지원 및 슬롯 현황 보기 👉 ${shareUrl}\n#코스프레_팀구 #팀코_구인 #코스라운지`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("X(트위터) 공유용 모집 문구와 링크가 클립보드에 복사되었습니다.");
    } catch {
      showToast("공유 문구가 준비되었습니다: " + shareUrl);
    }
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Cohesive CosLounge Rose + Charcoal Brand Canvas
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 675);
    bgGrad.addColorStop(0, "#1c151c");
    bgGrad.addColorStop(0.6, "#2c1724");
    bgGrad.addColorStop(1, "#4a1530");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 675);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(48, 44, 1104, 587, 24);
    ctx.fill();

    ctx.fillStyle = "#c81960";
    ctx.beginPath();
    ctx.roundRect(88, 82, 180, 38, 10);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px sans-serif";
    ctx.fillText("CosLounge 팀코 모집표", 104, 107);

    ctx.fillStyle = "#c81960";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(
      `${post.genre}  ·  ${event ? event.shortName : post.targetDate}  ·  ${post.region}`,
      286,
      108
    );

    ctx.fillStyle = "#141418";
    ctx.font = "bold 31px sans-serif";
    const trimmedTitle =
      post.title.length > 38 ? post.title.slice(0, 38) + "..." : post.title;
    ctx.fillText(trimmedTitle, 88, 168);

    ctx.fillStyle = "#555562";
    ctx.font = "19px sans-serif";
    ctx.fillText(
      `모집장 @${post.authorHandle}   ·   ${
        post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"
      }   ·   남은 공석 ${openCount}자리`,
      88,
      208
    );

    const visibleSlots = post.slots.slice(0, 8);
    visibleSlots.forEach((slot, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 88 + col * 524;
      const y = 242 + row * 82;

      ctx.fillStyle =
        slot.status === "open"
          ? "#fff1f6"
          : slot.status === "pending"
          ? "#f4f4f6"
          : "#f8f8fa";
      ctx.strokeStyle =
        slot.status === "open"
          ? "#c81960"
          : slot.status === "pending"
          ? "#868694"
          : "#e6e6ee";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 500, 68, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = slot.status === "filled" ? "#868694" : "#141418";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(slot.characterName, x + 22, y + 41);

      const statusText =
        slot.status === "open"
          ? "공석 · 모집중"
          : slot.status === "pending"
          ? "조율중"
          : `확정 (@${slot.matchedHandle || "완료"})`;
      ctx.fillStyle =
        slot.status === "open"
          ? "#c81960"
          : slot.status === "pending"
          ? "#555562"
          : "#868694";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(statusText, x + 310, y + 40);
    });

    ctx.fillStyle = "#868694";
    ctx.font = "17px sans-serif";
    ctx.fillText(
      `실시간 슬롯 확인 및 1:1 지원  ·  coslounge.com/team/${post.id}`,
      88,
      600
    );

    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `coslounge-team-${post.genre}.png`;
    a.click();
    showToast("X(트위터) 업로드용 모집표 PNG 이미지가 저장되었습니다.");
  };

  return (
    <Modal label="공유용 팀코 모집표" onClose={onClose} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[91dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="font-bold text-base text-[var(--ink)]">
              X (트위터) 공유용 팀코 모집표
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="공유용 모집표 닫기"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[var(--sub)] mt-1">
          현재 슬롯 현황이 그대로 반영된 이미지입니다. PNG로 저장해 X에 올리고 지원 링크를 붙여넣어 보세요.
        </p>

        {/* Brand-Unified Card Preview */}
        <div className="mt-4 rounded-2xl p-4 sm:p-5 bg-[#23151e] text-white">
          <div className="rounded-xl bg-white dark:bg-[#151821] text-[var(--ink)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[var(--accent)] text-white text-[11px] font-bold">
                  CosLounge 모집표
                </span>
                <span className="text-xs font-bold text-[var(--accent)]">
                  {post.genre}
                </span>
              </div>
              <span className="tnum text-xs font-semibold text-[var(--sub)]">
                {event ? event.shortName : post.targetDate} · {post.region}
              </span>
            </div>

            <h4 className="font-bold text-base sm:text-lg mt-2.5 line-clamp-1">
              {post.title}
            </h4>
            <p className="tnum text-xs text-[var(--sub)] mt-0.5">
              모집장 @{post.authorHandle} ·{" "}
              {post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"} · 남은 공석{" "}
              <strong className="text-[var(--accent)]">{openCount}자리</strong>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3.5">
              {post.slots.map((slot) => (
                <div
                  key={slot.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs ${
                    slot.status === "open"
                      ? "bg-[var(--wash)] border-[var(--accent)]/40 text-[var(--ink)]"
                      : slot.status === "pending"
                      ? "bg-[var(--quiet)] border-[var(--line-strong)] text-[var(--sub)]"
                      : "bg-[var(--quiet)]/70 border-transparent text-[var(--muted)]"
                  }`}
                >
                  <span className="font-bold truncate">{slot.characterName}</span>
                  <span
                    className={`font-bold shrink-0 ${
                      slot.status === "open"
                        ? "text-[var(--accent)]"
                        : "text-[var(--sub)]"
                    }`}
                  >
                    {slot.status === "open"
                      ? "공석"
                      : slot.status === "pending"
                      ? "조율중"
                      : `확정 (@${slot.matchedHandle || "완료"})`}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3.5 pt-2.5 border-t border-[var(--line)] flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span>실시간 지원 및 슬롯 확인</span>
              <span className="font-mono">coslounge.com/team/{post.id}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyTweetText}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--line-strong)] hover:bg-[var(--quiet)] text-xs font-bold text-[var(--ink)]"
          >
            <Copy className="w-3.5 h-3.5" />
            X 트윗 문구 복사
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            모집표 PNG 저장
          </button>
        </div>
      </div>
    </Modal>
  );
}
