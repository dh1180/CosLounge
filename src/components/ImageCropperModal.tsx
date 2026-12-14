"use client";

import React, { useEffect, useRef, useState } from "react";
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
  onCancel,
  onConfirm,
}: ImageCropperModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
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
      // Clamp extreme aspect ratios slightly only for preview sanity (e.g. 1:3 to 3:1)
      return Math.min(3, Math.max(0.35, natSize.w / natSize.h));
    }
    return ASPECT_PRESETS.find((p) => p.key === preset)?.ratio ?? aspect;
  })();

  // Fit crop frame comfortably inside a 360x320 stage regardless of portrait or landscape ratio
  const { frameW, frameH } = (() => {
    if (shape === "circle") return { frameW: 260, frameH: 260 };
    const maxW = 360;
    const maxH = 320;
    if (maxW / resolvedAspect <= maxH) {
      return { frameW: maxW, frameH: Math.round(maxW / resolvedAspect) };
    }
    return { frameW: Math.round(maxH * resolvedAspect), frameH: maxH };
  })();

  const clampOffset = (
    rawX: number,
    rawY: number,
    z: number,
    nat: { w: number; h: number } | null,
    fw = frameW,
    fh = frameH
  ) => {
    if (!nat) return { x: 0, y: 0 };
    const baseScale = Math.max(fw / nat.w, fh / nat.h);
    const dispW = nat.w * baseScale * z;
    const dispH = nat.h * baseScale * z;
    const maxX = Math.max(0, (dispW - fw) / 2);
    const maxY = Math.max(0, (dispH - fh) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, rawX)),
      y: Math.min(maxY, Math.max(-maxY, rawY)),
    };
  };

  useEffect(() => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setNatSize({ w: img.naturalWidth, h: img.naturalHeight });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const handleSelectPreset = (nextPreset: AspectPresetKey) => {
    setPreset(nextPreset);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom, natSize));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(
      clampOffset(
        dragRef.current.originX + dx,
        dragRef.current.originY + dy,
        zoom,
        natSize
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img || !natSize) {
      onConfirm(imageSrc);
      return;
    }

    // If keeping full original ratio with no zoom/pan, resize cleanly up to 1600px longest side
    if (
      shape === "rect" &&
      allowAspectChoice &&
      preset === "original" &&
      zoom === 1 &&
      offset.x === 0 &&
      offset.y === 0
    ) {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(natSize.w, natSize.h));
      const outW = Math.max(1, Math.round(natSize.w * scale));
      const outH = Math.max(1, Math.round(natSize.h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onConfirm(imageSrc);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, outW, outH);
      onConfirm(canvas.toDataURL("image/jpeg", 0.92));
      return;
    }

    const baseScale = Math.max(frameW / natSize.w, frameH / natSize.h);
    const totalScale = baseScale * zoom;
    const srcW = frameW / totalScale;
    const srcH = frameH / totalScale;
    const srcX = (natSize.w - srcW) / 2 - offset.x / totalScale;
    const srcY = (natSize.h - srcH) / 2 - offset.y / totalScale;

    let outW: number;
    let outH: number;
    if (shape === "circle") {
      outW = 512;
      outH = 512;
    } else if (resolvedAspect >= 1) {
      outW = 1400;
      outH = Math.round(outW / resolvedAspect);
    } else {
      outH = 1600;
      outW = Math.round(outH * resolvedAspect);
    }

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      onConfirm(imageSrc);
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    onConfirm(dataUrl);
  };

  const baseScale = natSize
    ? Math.max(frameW / natSize.w, frameH / natSize.h)
    : 1;
  const dispW = natSize ? natSize.w * baseScale * zoom : frameW;
  const dispH = natSize ? natSize.h * baseScale * zoom : frameH;

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--line)] p-6 shadow-2xl space-y-4 my-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--ink)]">{title}</h3>
            <p className="text-xs text-[var(--sub)] mt-0.5 flex items-center gap-1">
              <Move className="w-3 h-3" />
              드래그로 위치를 맞추고 슬라이더로 확대하세요.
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
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: frameW, height: frameH }}
            className={`relative overflow-hidden cursor-grab active:cursor-grabbing touch-none ring-2 ring-white/90 shadow-xl ${
              shape === "circle" ? "rounded-full" : "rounded-xl"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt="크롭 대상 사진"
              draggable={false}
              style={{
                width: `${dispW}px`,
                height: `${dispH}px`,
                left: "50%",
                top: "50%",
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
              }}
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
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="flex-1 accent-[var(--accent)] cursor-pointer"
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
            onClick={handleApplyCrop}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold"
          >
            <Check className="w-4 h-4" />
            이 영역으로 적용
          </button>
        </div>
      </div>
    </div>
  );
}
