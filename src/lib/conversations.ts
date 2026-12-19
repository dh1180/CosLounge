import type { ChatMessage, ChatRoom, CommunityPost } from "./types";

export const COMMENT_LIMIT = 1000;
export const MESSAGE_LIMIT = 2000;

// PostgreSQL char_length counts Unicode code points, not JS UTF-16 code units.
export function remaining(text: string, limit: number) {
  return limit - Array.from(text.trim()).length;
}

export function communityHref(post: Pick<CommunityPost, "visibility" | "id">) {
  const id = encodeURIComponent(post.id);
  return post.visibility === "public" ? "/community/post/" + id : "/community#" + id;
}

export function threadView(post: CommunityPost, isBlocked: (handle: string) => boolean) {
  const comments = post.comments.filter((c) => !isBlocked(c.authorHandle));
  const count = post.hasMoreComments ? "전체 " + (post.commentCount ?? post.comments.length) : comments.length;
  return { comments, count };
}

export function changedReaction(post: CommunityPost, kind: "like" | "repost", desired: boolean) {
  const flag = kind === "like" ? "likedByMe" : "repostedByMe";
  const count = kind === "like" ? "likeCount" : "repostCount";
  if (!!post[flag] === desired) return post;
  return {
    ...post,
    [flag]: desired,
    [count]: Math.max(0, (post[count] ?? 0) + (desired ? 1 : -1)),
  };
}

// Serialize each button's writes. A newer click during an outstanding request
// supersedes it, but a failure restores the last confirmed server state.
export function reactionQueue() {
  const pending = new Map<string, { desired: boolean }>();
  return async (
    key: string, confirmed: boolean, paint: (desired: boolean) => void,
    write: (desired: boolean) => Promise<void>
  ) => {
    const active = pending.get(key);
    if (active) {
      active.desired = !active.desired;
      paint(active.desired);
      return;
    }
    const entry = { desired: !confirmed };
    pending.set(key, entry);
    paint(entry.desired);
    try {
      while (confirmed !== entry.desired) {
        const request = entry.desired;
        await write(request);
        confirmed = request;
      }
      paint(confirmed);
    } catch (error) {
      paint(confirmed);
      throw error;
    } finally {
      pending.delete(key);
    }
  };
}

export function chatMessage(
  id: string, senderHandle: string, body: string, sentAt: string,
  imageUrl?: string, isApplicationForm = false
): ChatMessage {
  return {
    id, senderHandle, body, sentAt, imageUrl, isApplicationForm,
    createdAt: new Date(sentAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
  };
}

function time(iso?: string) {
  return iso ? Date.parse(iso) : 0;
}

// A receipt, a Realtime event and a reconnect may report the same message.
// Keep the loaded history, but never append two copies or regress the room order.
export function mergeRooms(previous: ChatRoom[], incoming: ChatRoom[]): ChatRoom[] {
  const byId = new Map(previous.map((room) => [room.id, room]));
  for (const fresh of incoming) {
    const existing = byId.get(fresh.id);
    if (!existing) {
      byId.set(fresh.id, fresh);
      continue;
    }
    const messages = new Map(existing.messages.map((message) => [message.id, message]));
    for (const message of fresh.messages) messages.set(message.id, message);
    const lastMessageAt = time(existing.lastMessageAt) > time(fresh.lastMessageAt)
      ? existing.lastMessageAt : fresh.lastMessageAt;
    byId.set(fresh.id, {
      ...existing, ...fresh,
      reviewedByMe: existing.reviewedByMe || fresh.reviewedByMe,
      matchConfirmed: existing.matchConfirmed || fresh.matchConfirmed,
      hasEarlier: existing.hasEarlier ?? fresh.hasEarlier,
      lastMessageAt,
      messages: Array.from(messages.values()).sort((a, b) => time(a.sentAt) - time(b.sentAt)),
    });
  }
  return Array.from(byId.values()).sort((a, b) => time(b.lastMessageAt) - time(a.lastMessageAt));
}

export function addMessage(rooms: ChatRoom[], roomId: string, message: ChatMessage, fallback?: ChatRoom) {
  const room = rooms.find((r) => r.id === roomId) ?? fallback;
  if (!room) return rooms;
  return mergeRooms(rooms, [{ ...room, lastMessageAt: message.sentAt, messages: [message] }]);
}
