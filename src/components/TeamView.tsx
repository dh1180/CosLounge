"use client";

import { LayoutGrid, List } from "lucide-react";
import { useBrowserState } from "@/context/useBrowserState";

const isList = (value: unknown) => typeof value === "boolean";

export function useTeamView() {
  const [list, setList] = useBrowserState("team-list", false, isList, "localStorage");
  const switcher = (
    <span className="team-view" role="group" aria-label="모집글 보기 방식">
      <button type="button" aria-pressed={!list} aria-label="카드 보기" title="카드 보기" onClick={() => setList(false)}><LayoutGrid size={18} /></button>
      <button type="button" aria-pressed={list} aria-label="목록 보기" title="목록 보기" onClick={() => setList(true)}><List size={19} /></button>
    </span>
  );
  return { list, switcher };
}
