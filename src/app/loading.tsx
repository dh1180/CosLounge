export default function Loading() {
  return (
    <div
      className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[var(--sub)]"
      role="status"
      aria-live="polite"
    >
      <div className="w-7 h-7 rounded-full border-2 border-[var(--line-strong)] border-t-[var(--accent)] animate-spin" />
      <span>코스라운지 화면을 불러오는 중...</span>
    </div>
  );
}
