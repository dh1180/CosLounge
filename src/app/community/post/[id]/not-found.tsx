import Link from "next/link";

export default function UnavailablePost() {
  return (
    <section className="cm-panel mx-auto max-w-2xl space-y-4 p-8 text-center">
      <h1 className="page-heading font-bold">공개된 게시글을 찾을 수 없어요</h1>
      <p className="text-[var(--sub)]">삭제되었거나 공개 범위가 변경된 글일 수 있어요.</p>
      <Link href="/community" className="inline-block font-semibold text-[var(--accent)]">
        커뮤니티로 돌아가기
      </Link>
    </section>
  );
}
