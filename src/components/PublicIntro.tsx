"use client";

import type { ReactNode } from "react";
import { useCosMeet } from "@/context/CosMeetContext";

// A public, read-only introduction while the signed-in view is loading.
export function PublicIntro({ preview, children }: { preview: ReactNode; children: ReactNode }) {
  const { isHydrating } = useCosMeet();
  return isHydrating ? preview : children;
}
