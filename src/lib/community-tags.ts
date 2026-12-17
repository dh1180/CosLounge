// Preserve the first spelling for display, but compare tags case-insensitively.
export function tagKey(tag: string) {
  return tag.toLowerCase();
}

function uniqueTags(values: string[]) {
  const tags = new Map<string, string>();
  for (const tag of values) {
    const key = tagKey(tag);
    if (!tags.has(key)) tags.set(key, tag);
  }
  return [...tags.values()];
}

// Match links first so URL fragments stay in the body. Consume commas only
// between consecutive tags, e.g. "#서코, #팀코".
const TAG_OR_URL = /(?:https?:\/\/|www\.)\S+|#([가-힣a-z0-9_]+)(?:[,，](?=[ \t]*#[가-힣a-z0-9_]))?/gi;

export function parseCommunityText(content: string) {
  const tags: string[] = [];
  const stripped = content.replace(TAG_OR_URL, (match, tag?: string) => {
    if (!tag) return match;
    tags.push(tag);
    return "";
  });
  if (!tags.length) return { body: content, tags };
  const body = stripped
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\r?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { body, tags: uniqueTags(tags) };
}

// Keep the draft intact for editing. Only the feed hides the inline tokens.
export function communityDraft(text: string) {
  const content = text.trim();
  const { tags } = parseCommunityText(content);
  const title = content.split(/\r?\n/, 1)[0].slice(0, 60) || "새 코스프레 포스트";
  return { title, content, tags };
}

export function communityDisplay(post: { content: string; title: string; tags: string[] }) {
  const { body, tags } = parseCommunityText(post.content);
  // Older posts with a separate headline can have tags outside the draft.
  // Auto-titled posts may have obsolete tags from edits or the old default.
  const heading = post.content.startsWith(post.title) ? "" : post.title;
  const extra = heading && post.content && !tags.length ? uniqueTags(post.tags) : [];
  const editText = extra.length
    ? post.content + "\n" + extra.map((tag) => "#" + tag).join(" ")
    : post.content;
  return { body, heading, editText, tags: extra.length ? extra : tags };
}

export function trendingCommunityTags(posts: { tags: string[] }[]) {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const post of posts) {
    for (const tag of post.tags) {
      const key = tagKey(tag);
      const entry = counts.get(key);
      if (entry) entry.count++;
      else counts.set(key, { tag, count: 1 });
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 6);
}
