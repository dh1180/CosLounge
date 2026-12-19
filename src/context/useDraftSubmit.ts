"use client";

import { useRef, useState } from "react";

// Keep a stable id for an unchanged draft after a timeout. Editing the draft
// makes it a separate write. A double-click cannot start a concurrent request.
export function useDraftSubmit() {
  const pending = useRef(false);
  const attempt = useRef<{ fields: unknown[]; id: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(fields: unknown[], write: (id: string) => Promise<boolean>) {
    if (pending.current) return false;
    const last = attempt.current;
    const id = last && fields.length === last.fields.length && fields.every((field, i) => field === last.fields[i])
      ? last.id : globalThis.crypto?.randomUUID?.() ?? "local-" + Date.now();
    attempt.current = { fields, id };
    pending.current = true;
    setBusy(true);
    try {
      const success = await write(id);
      if (success) attempt.current = null;
      return success;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { busy, submit };
}
