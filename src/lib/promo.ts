import type { CosUser } from "./types";

const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase();

export function matchesPromo(user: CosUser, query: string, loggedIn: boolean) {
  if (user.onboardingCompleted === false || (!loggedIn && user.visibility !== "public")) return false;
  const text = normalize(query);
  if (!text) return true;

  const link = text.match(/^(?:(?:https?:\/\/)?(?:www\.)?coslounge\.com)?\/(?:@|%40|u\/)([a-z0-9_]+)\/?(?:[?#].*)?$/);
  if (link) return normalize(user.handle) === link[1];
  const handle = text.replace(/^@+/, "").trim();
  if (!handle) return false;
  if ([user.handle, user.xHandle].some(value => value && normalize(value).includes(handle))) return true;
  return [user.nickname, ...user.mainGenres, user.tendency.headline, user.bio]
    .some(value => value && normalize(value).includes(text));
}
