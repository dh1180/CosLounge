"use client";

import React, { useEffect } from "react";
import { Modal } from "@/components/Modal";
import { ProfileImage } from "@/components/UserBadges";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxItem {
  imageUrl: string;
  title?: string;
  genre?: string;
  caption?: string;
}

export function ImageLightbox({
  items,
  index,
  onChangeIndex,
  onClose,
}: {
  items: LightboxItem[];
  index: number;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}) {
  const current = items[index];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && items.length > 1) {
        onChangeIndex((index - 1 + items.length) % items.length);
      }
      if (e.key === "ArrowRight" && items.length > 1) {
        onChangeIndex((index + 1) % items.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, items.length, onChangeIndex]);

  if (!current) return null;

  return (
    <Modal label="포트폴리오 사진 보기"
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-8"
      onClose={onClose}
    >
      {/* Top Bar */}
      <div
        className="w-full max-w-5xl flex items-center justify-between text-white mb-3"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="tnum text-xs font-semibold text-white/75">
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Image Container */}
      <div
        className="relative w-full max-w-5xl flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {items.length > 1 && (
          <button
            type="button"
            onClick={() =>
              onChangeIndex((index - 1 + items.length) % items.length)
            }
            aria-label="이전 사진"
            className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <ProfileImage
          src={current.imageUrl}
          alt={current.title || "포트폴리오 사진"}
          className="max-h-[72vh] max-w-full rounded-xl object-contain shadow-2xl"
          fallback={<p role="status" className="py-16 text-sm text-white">사진을 불러오지 못했어요.</p>}
        />

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((index + 1) % items.length)}
            aria-label="다음 사진"
            className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Caption Bar */}
      {(current.title || current.caption || current.genre) && (
        <div
          className="w-full max-w-3xl mt-4 text-center text-white space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          {current.genre && (
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/15 text-xs font-semibold">
              {current.genre}
            </span>
          )}
          {current.title && (
            <p className="font-bold text-base sm:text-lg">{current.title}</p>
          )}
          {current.caption && (
            <p className="text-sm text-white/75">{current.caption}</p>
          )}
        </div>
      )}
    </Modal>
  );
}
