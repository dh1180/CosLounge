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
const TAG_OR_URL = /(?:https?:\/\/|www\.)\S+|#([\p{L}\p{N}_][\p{L}\p{N}\p{M}_]*)(?:[,，](?=[ \t]*#[\p{L}\p{N}_]))?/giu;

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
  const title = Array.from(content.split(/\r?\n/, 1)[0]).slice(0, 60).join("") || "새 코스프레 포스트";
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

// A preview uses the first short, tag-free line as its link. Don't repeat
// the auto-generated title (which can still contain inline hashtags).
export function communityPreview(post: Parameters<typeof communityDisplay>[0], board: string) {
  const display = communityDisplay(post);
  const [first, ...rest] = display.body.split(/\r?\n/);
  if (!display.heading && first && Array.from(first).length <= 65) {
    return { ...display, heading: first, body: rest.join("\n").trimStart() };
  }
  return { ...display, heading: display.heading || board };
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
