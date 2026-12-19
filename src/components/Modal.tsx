"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useCosMeet } from "@/context/CosMeetContext";
import { openModal, wrapModalFocus } from "@/lib/modal-focus";

/** Mount only while open. Native dialogs keep the underlying page inert, including nested editors. */
export function Modal({ label, onClose, className, children, closeOnBackdrop = true }: {
  label: string;
  onClose: () => void;
  className: string;
  children: ReactNode;
  closeOnBackdrop?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { toast } = useCosMeet();

  useLayoutEffect(() => openModal(ref.current!), []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-modal="true"
      className={`m-0 h-dvh w-full max-h-none max-w-none border-0 text-inherit overscroll-contain backdrop:bg-transparent ${className}`}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        const dialog = event.currentTarget;
        if (event.key !== "Tab" || (event.target as Element).closest("dialog") !== dialog) return;
        if (wrapModalFocus(dialog, event.shiftKey)) event.preventDefault();
      }}
    >
      {children}
      {/* The regular toast outside the dialog is inert while a native modal is active. */}
      {toast && (
        <p role="status" className="site-toast fixed bottom-6 left-4 right-4 mx-auto max-w-md rounded-xl bg-[var(--ink)] text-[var(--surface)] px-5 py-3.5 text-sm font-medium shadow-xl">
          {toast}
        </p>
      )}
    </dialog>
  );
}
