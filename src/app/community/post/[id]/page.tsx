import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { MentionText } from "@/components/MentionText";
import { communityDisplay } from "@/lib/community-tags";
import { getSupabaseUrl } from "@/lib/env";
import { communityPage } from "@/lib/share-metadata";
import { getPublicCommunityPostForSeo } from "@/lib/supabase/server-queries";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };
const boards = { free: "자유", gallery: "코스 사진", tips: "질문 · 팁", review: "행사 후기" };

async function readPost({ params }: Props) {
  const post = await getPublicCommunityPostForSeo((await params).id);
  if (!post) notFound();
  const display = communityDisplay(post);
  const board = boards[post.board] || "커뮤니티";
  return { post, board, tags: display.tags, ...communityPage(post, display, board) };
}

export async function generateMetadata(props: Props) {
  return (await readPost(props)).metadata;
}

function isPublicUpload(src: string) {
  const supabase = getSupabaseUrl();
  const origins = [
    supabase && `${supabase.replace(/\/+$/, "")}/storage/v1/object/public/coslounge-media`,
    process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, ""),
    "https://media.coslounge.com",
  ];
  return typeof src === "string" && origins.some(base => base && src.startsWith(`${base}/uploads/`));
}

export default async function CommunityPostPage(props: Props) {
  const { post, board, date, heading, body, tags } = await readPost(props);
  const images = post.imageUrls.filter(isPublicUpload).slice(0, 4);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/community" className="inline-flex items-center gap-2 text-sm font-semibold">
        <ArrowLeft size={16} aria-hidden /> 커뮤니티 목록
      </Link>
      <article className="cm-panel space-y-5 p-5 sm:p-7 [overflow-wrap:anywhere]">
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-[var(--sub)]">
            {board !== heading && <span className="font-semibold text-[var(--accent)]">{board}</span>}
            <time dateTime={post.createdAt}>{date}</time>
          </div>
          <h1 className="page-heading font-bold"><MentionText text={heading} /></h1>
        </header>
        {body && <p className="whitespace-pre-wrap leading-relaxed"><MentionText text={body} /></p>}
        {images.map((src, index) => (
          <Image key={index} src={src} width={1000} height={1000}
            alt={`게시글 첨부 사진 ${index + 1}`} className="h-auto w-full rounded-xl" />
        ))}
        {tags.length > 0 && (
          <p className="text-sm font-medium text-[var(--accent)]">{tags.map(tag => "#" + tag).join(" ")}</p>
        )}
        <footer className="border-t border-[var(--line)] pt-4">
          <Link href={`/community#${post.id}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
            <MessageCircle size={16} aria-hidden /> 커뮤니티에서 댓글 보기
          </Link>
        </footer>
      </article>
    </div>
  );
}
