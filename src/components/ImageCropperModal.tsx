"use client";

import React, { useRef, useState } from "react";
import { Modal } from "@/components/Modal";
import { cropDrag, imageCrop } from "@/lib/image-crop";
import { Check, Move, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

type AspectPresetKey = "original" | "3:4" | "1:1" | "4:3" | "16:9";

const ASPECT_PRESETS: { key: AspectPresetKey; label: string; ratio?: number }[] = [
  { key: "original", label: "원본 비율" },
  { key: "3:4", label: "3:4 세로", ratio: 3 / 4 },
  { key: "1:1", label: "1:1 정방형", ratio: 1 },
  { key: "4:3", label: "4:3 가로", ratio: 4 / 3 },
];

interface ImageCropperModalProps {
  imageSrc: string;
  shape: "circle" | "rect";
  aspect?: number; // fixed aspect ratio (1 for circle, 16/9 for cover, etc.)
  allowAspectChoice?: boolean;
  defaultPreset?: AspectPresetKey;
  title: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

export function ImageCropperModal({
  imageSrc,
  shape,
  aspect = shape === "circle" ? 1 : 4 / 3,
  allowAspectChoice = false,
  defaultPreset = "original",
  title,
  busy = false,
  onCancel,
  onConfirm,
}: ImageCropperModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [error, setError] = useState("");
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [preset, setPreset] = useState<AspectPresetKey>(
    allowAspectChoice ? defaultPreset : "4:3"
  );
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const resolvedAspect = (() => {
    if (shape === "circle") return 1;
    if (!allowAspectChoice) return aspect;
    if (preset === "original") {
      if (!natSize) return 3 / 4;
      return natSize.w / natSize.h;
    }
    return ASPECT_PRESETS.find((p) => p.key === preset)?.ratio ?? aspect;
  })();

  const crop = natSize && imageCrop(natSize, resolvedAspect, zoom, offset);
  const maxWidth = shape === "circle" ? 260 : Math.min(360, 320 * resolvedAspect);

  const handleSelectPreset = (nextPreset: AspectPresetKey) => {
    setPreset(nextPreset);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setZoom(clampedZoom);
    if (natSize) setOffset((prev) => imageCrop(natSize, resolvedAspect, clampedZoom, prev).pan);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!crop || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !crop || !natSize || !e.isPrimary) return;
    const delta = cropDrag(crop, e.currentTarget.getBoundingClientRect(), {
      x: e.clientX - dragRef.current.startX,
      y: e.clientY - dragRef.current.startY,
    });
    setOffset(imageCrop(natSize, resolvedAspect, zoom, {
      x: dragRef.current.originX + delta.x,
      y: dragRef.current.originY + delta.y,
    }).pan);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!crop || !natSize) return;
    const dx = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    const dy = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    setOffset(imageCrop(natSize, resolvedAspect, zoom, {
      x: crop.pan.x + dx * crop.w * 0.03,
      y: crop.pan.y + dy * crop.h * 0.03,
    }).pan);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active && e.isPrimary) {
      dragRef.current.active = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img || !natSize || !crop) return;

    const canvas = document.createElement("canvas");
    // Preserve the original resolution for an uncropped portfolio photo (up to 1600px).
    const original = allowAspectChoice && preset === "original" && zoom === 1;
    const maxDim = original ? Math.min(1600, Math.max(natSize.w, natSize.h))
      : shape === "circle" ? 512 : resolvedAspect >= 1 ? 1400 : 1600;
    const scale = maxDim / Math.max(crop.w, crop.h);
    canvas.width = Math.max(1, Math.round(crop.w * scale));
    canvas.height = Math.max(1, Math.round(crop.h * scale));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("이 기기에서 사진을 편집하지 못했어요. 다른 사진을 선택해 주세요.");
      return;
    }

    let dataUrl: string;
    try {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    } catch {
      setError("사진을 자르지 못했어요. 다른 사진을 선택해 주세요.");
      return;
    }
    onConfirm(dataUrl);
  };

  return (
    <Modal label={title} onClose={() => { if (!busy) onCancel(); }} closeOnBackdrop={false}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div aria-busy={busy} className="w-full min-w-0 max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-4 sm:p-6 shadow-2xl space-y-4">
        <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--ink)]">{title}</h3>
            <p className="text-xs text-[var(--sub)] mt-0.5 flex items-center gap-1">
              <Move className="w-3 h-3" />
              드래그나 방향키로 위치를 맞추고 슬라이더로 확대하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aspect Ratio Selector for Portrait / Original Cosplay Photos */}
        {shape === "rect" && allowAspectChoice && (
          <div className="grid grid-cols-4 gap-1.5">
            {ASPECT_PRESETS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={preset === opt.key}
                onClick={() => handleSelectPreset(opt.key)}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                  preset === opt.key
                    ? "border-[var(--accent)] bg-[var(--wash)] text-[var(--accent)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--sub)] hover:text-[var(--ink)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Interactive Crop Stage */}
        <div className="flex items-center justify-center bg-[#111217] rounded-xl py-5 px-4 overflow-hidden select-none min-h-[260px]">
          <div
            role="group"
            aria-label="사진 위치 조절, 방향키로 이동"
            tabIndex={busy ? -1 : 0}
            onKeyDown={busy ? undefined : handleKeyDown}
            onPointerDown={busy ? undefined : handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: "100%", maxWidth, aspectRatio: resolvedAspect, flexShrink: 0 }}
            className={`relative overflow-hidden cursor-grab active:cursor-grabbing touch-none ring-2 ring-white/90 shadow-xl ${
              shape === "circle" ? "rounded-full" : "rounded-xl"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt="크롭 대상 사진"
              draggable={false}
              ref={imgRef}
              onLoad={(event) => {
                const img = event.currentTarget;
                setNatSize({ w: img.naturalWidth, h: img.naturalHeight });
                setError("");
              }}
              onError={() => {
                setNatSize(null);
                setError("사진을 읽지 못했어요. 다른 파일을 선택해 주세요.");
              }}
              style={crop?.preview}
              className="absolute max-w-none pointer-events-none select-none"
            />

            {/* Subtle Rule-of-Thirds Guide */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
              <div className="border-r border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-b border-white/60" />
              <div className="border-r border-white/60" />
              <div className="border-r border-white/60" />
              <div />
            </div>
          </div>
        </div>

        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        {/* Zoom Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.15)}
            aria-label="축소"
            className="p-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-[var(--sub)]"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <input
            type="range"
            aria-label="사진 확대 비율"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="min-w-0 flex-1 accent-[var(--accent)] cursor-pointer"
          />

          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.15)}
            aria-label="확대"
            className="p-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-[var(--sub)]"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <span className="tnum text-xs font-bold text-[var(--sub)] w-10 text-right">
            {zoom.toFixed(1)}x
          </span>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            title="위치·확대 초기화"
            className="p-1.5 rounded-lg border border-[var(--line)] hover:bg-[var(--quiet)] text-[var(--sub)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[var(--line-strong)] text-sm font-semibold text-[var(--ink)]"
          >
            취소
          </button>
          <button
            type="button"
            disabled={!crop}
            onClick={handleApplyCrop}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
          >
            <Check className="w-4 h-4" />
            {busy ? "저장 중…" : "이 영역으로 적용"}
          </button>
        </div>
        </fieldset>
      </div>
    </Modal>
  );
}
