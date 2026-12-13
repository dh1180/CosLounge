"use client";

import { Bookmark } from "lucide-react";
import { useCosMeet } from "@/context/CosMeetContext";

export function SaveButton({ item, title, compact = false }: {
  item: string;
  title: string;
  compact?: boolean;
}) {
  const { saved, toggleSaved } = useCosMeet();
  const active = saved.includes(item);
  const label = active ? "저장 해제" : "보관함에 저장";
  return (
    <button type="button" className={compact ? "save-button compact" : "save-button"}
      aria-pressed={active} aria-label={title + " " + label} title={label}
      onClick={() => toggleSaved(item)}>
      <Bookmark size={18} fill={active ? "currentColor" : "none"} />
      {!compact && (active ? "저장됨" : "저장")}
    </button>
  );
}
