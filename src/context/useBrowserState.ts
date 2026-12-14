"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

// The server and first client render both use the demo seed. Never write it
// over an existing browser snapshot before the latter has been restored.
export function useBrowserState<T>(
  name: string,
  initial: T,
  accepts: (value: unknown) => boolean,
  scope: "localStorage" | "sessionStorage" = "sessionStorage",
  enabled = true,
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState(initial);
  const initialRef = useRef(initial);
  const acceptsRef = useRef(accepts);
  const restored = useRef(initial);
  const [failed, setFailed] = useState(false);
  const key = "coslounge:v1:" + name;

  useEffect(() => {
    initialRef.current = initial;
    acceptsRef.current = accepts;
  }, [initial, accepts]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    function restore(raw: string | null) {
      const parsed = raw === null ? initialRef.current : JSON.parse(raw);
      if (!acceptsRef.current(parsed)) throw new Error("Invalid saved data");
      restored.current = parsed;
      setValue(parsed);
    }
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return;
      try {
        restore(window[scope].getItem(key));
      } catch {
        setFailed(true);
      }
    }
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        restore(window[scope].getItem(key));
      } catch {
        setFailed(true);
      }
    });
    if (scope === "localStorage") window.addEventListener("storage", sync);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", sync);
    };
  }, [enabled, key, scope]);

  useEffect(() => {
    if (!enabled) return;
    if (value === restored.current) return;
    try {
      const storage = window[scope];
      storage.setItem(key, JSON.stringify(value));
      restored.current = value;
      queueMicrotask(() => setFailed(false));
    } catch {
      queueMicrotask(() => setFailed(true));
    }
  }, [enabled, key, scope, value]);

  return [value, setValue, failed];
}
