/** Restore focus even if React unmounts the opener's dialog before the native close event. */
export function openModal(dialog: HTMLDialogElement) {
  const doc = dialog.ownerDocument;
  const opener = doc.activeElement;
  dialog.showModal();
  return () => {
    dialog.close();
    if (opener?.isConnected && opener !== doc.activeElement && "focus" in opener) {
      (opener as HTMLElement).focus({ preventScroll: true });
    }
  };
}

/** Keep Tab inside the current editor, including after async actions disable its controls. */
export function wrapModalFocus(dialog: HTMLDialogElement, backwards: boolean): boolean {
  const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
    "a[href],button,input,select,textarea,[tabindex],[contenteditable=true]"
  )).filter(item => item.tabIndex >= 0 && !item.matches(":disabled") &&
    item.closest("dialog") === dialog && item.getClientRects().length);
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = dialog.ownerDocument.activeElement;
  if (active === (backwards ? first : last) || !controls.some(item => item === active)) {
    (backwards ? last : first)?.focus();
    return true;
  }
  return false;
}
