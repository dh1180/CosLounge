"use client";

import React from "react";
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
    const text = `[코스밋 팀코 모집] ${post.genre} — ${post.title}\n📅 ${
      event ? event.shortName : post.targetDate
    } | 📍 ${post.region}\n✨ 현재 공석(${openCount}자리): ${
      openChars || "전원 모집 완료"
    }\n지원 및 슬롯 현황 보기 👉 ${shareUrl}\n#코스프레_팀구 #팀코_구인 #코스밋`;
    try {
      await navigator.clipboard.writeText(text);
      showToast("X(트위터) 공유용 모집 문구와 링크가 클립보드에 복사되었습니다!");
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

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 675);
    bgGrad.addColorStop(0, "#1b1438");
    bgGrad.addColorStop(0.55, "#2c1b5a");
    bgGrad.addColorStop(1, "#4c1d57");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 675);

    // Card inner container
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.roundRect(48, 44, 1104, 587, 28);
    ctx.fill();

    // Top badge
    ctx.fillStyle = "#7c3aed";
    ctx.beginPath();
    ctx.roundRect(88, 82, 190, 38, 19);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("CosMeet 팀코 모집표", 108, 107);

    // Genre & Date meta
    ctx.fillStyle = "#6d28d9";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(
      `${post.genre}  |  ${event ? event.shortName : post.targetDate}  |  ${post.region}`,
      298,
      108
    );

    // Title
    ctx.fillStyle = "#18181b";
    ctx.font = "bold 32px sans-serif";
    const trimmedTitle =
      post.title.length > 38 ? post.title.slice(0, 38) + "..." : post.title;
    ctx.fillText(trimmedTitle, 88, 168);

    // Sub info
    ctx.fillStyle = "#52525b";
    ctx.font = "20px sans-serif";
    ctx.fillText(
      `모집장: @${post.authorHandle}   •   연령조건: ${
        post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"
      }   •   남은 공석: ${openCount}자리`,
      88,
      208
    );

    // Slots Grid (up to 8 slots rendered cleanly)
    const visibleSlots = post.slots.slice(0, 8);
    visibleSlots.forEach((slot, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 88 + col * 524;
      const y = 242 + row * 82;

      ctx.fillStyle =
        slot.status === "open"
          ? "#f5f3ff"
          : slot.status === "pending"
          ? "#fffbeb"
          : "#f4f4f5";
      ctx.strokeStyle =
        slot.status === "open"
          ? "#8b5cf6"
          : slot.status === "pending"
          ? "#f59e0b"
          : "#d4d4d8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 500, 68, 16);
      ctx.fill();
      ctx.stroke();

      // Character Name
      ctx.fillStyle = "#18181b";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(slot.characterName, x + 22, y + 42);

      // Status Pill
      const statusText =
        slot.status === "open"
          ? "공석 · 모집중"
          : slot.status === "pending"
          ? "지원 조율중"
          : `확정 (@${slot.matchedHandle || "완료"})`;
      ctx.fillStyle =
        slot.status === "open"
          ? "#6d28d9"
          : slot.status === "pending"
          ? "#b45309"
          : "#71717a";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(statusText, x + 310, y + 41);
    });

    // Footer bar
    ctx.fillStyle = "#71717a";
    ctx.font = "18px sans-serif";
    ctx.fillText(
      `실시간 슬롯 확인 및 1:1 간편 지원  •  cosmeet.kr/team/${post.id}`,
      88,
      600
    );

    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `cosmeet-team-${post.genre}.png`;
    a.click();
    showToast("X(트위터) 업로드용 모집표 PNG 이미지가 저장되었습니다!");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#181526] border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-violet-600" />
            <h3 className="font-extrabold text-base">
              X (트위터) 공유용 팀코 모집표 자동 생성
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          슬롯 공석·확정 현황이 실시간 반영된 이미지입니다. 이미지를 저장해 X에 올리고 지원 링크를 함께 붙여넣어 보세요!
        </p>

        {/* Visual Card Preview */}
        <div
          className={`mt-4 rounded-2xl p-4 sm:p-5 bg-gradient-to-br ${post.bannerGradient} text-white shadow-lg`}
        >
          <div className="rounded-2xl bg-white/95 dark:bg-zinc-950/90 text-zinc-900 dark:text-zinc-100 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-violet-600 text-white text-[11px] font-bold">
                  CosMeet 팀코 모집표
                </span>
                <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                  {post.genre}
                </span>
              </div>
              <span className="text-xs font-semibold text-zinc-500">
                {event ? event.shortName : post.targetDate} · {post.region}
              </span>
            </div>

            <h4 className="font-extrabold text-base sm:text-lg mt-2.5 line-clamp-1">
              {post.title}
            </h4>
            <p className="text-xs text-zinc-500 mt-0.5">
              모집장 @{post.authorHandle} ·{" "}
              {post.ageLimit === "adult_only" ? "성인 한정" : "연령 무관"} · 남은 공석{" "}
              <strong className="text-violet-600 dark:text-violet-400">
                {openCount}자리
              </strong>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3.5">
              {post.slots.map((slot) => (
                <div
                  key={slot.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                    slot.status === "open"
                      ? "bg-violet-50/90 border-violet-300 dark:bg-violet-950/50 dark:border-violet-700"
                      : slot.status === "pending"
                      ? "bg-amber-50/90 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700"
                      : "bg-zinc-100 border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800 opacity-75"
                  }`}
                >
                  <span className="font-bold truncate">{slot.characterName}</span>
                  <span
                    className={`font-bold shrink-0 ${
                      slot.status === "open"
                        ? "text-violet-700 dark:text-violet-300"
                        : slot.status === "pending"
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-zinc-500"
                    }`}
                  >
                    {slot.status === "open"
                      ? "● 공석"
                      : slot.status === "pending"
                      ? "◐ 조율중"
                      : `✓ @${slot.matchedHandle || "확정"}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3.5 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
              <span>실시간 지원 및 슬롯 확인</span>
              <span className="font-mono">cosmeet.kr/team/{post.id}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCopyTweetText}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:border-violet-400 text-xs font-bold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            X 트윗 문구 + 링크 복사
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            모집표 PNG 이미지 저장
          </button>
        </div>
      </div>
    </div>
  );
}
