import type { CosEvent, CosUser, ActivityRole, SlotRoleType } from "./types";

export interface ParsedTeamDraft {
  title: string;
  genre: string;
  eventId: string;
  purpose: "event" | "studio" | "outdoor";
  targetDate: string;
  region: string;
  ageLimit: "all" | "adult_only";
  openChatUrl: string;
  description: string;
  slots: {
    characterName: string;
    roleType: SlotRoleType;
    status: "open" | "filled";
  }[];
  sourceXUrl: string;
}

export interface ParsedPromoDraft {
  nickname: string;
  xHandle: string;
  roles: ActivityRole[];
  mainGenres: string[];
  region: string;
  ageGroup: "adult" | "minor" | "";
  playStyle: "즐코 위주" | "퀄코·싱크 중심" | "즐코·퀄코 밸런스";
  socialTags: string[];
  headline: string;
  bio: string;
}

const KNOWN_GENRES = [
  "원신",
  "붕괴: 스타레일",
  "스타레일",
  "블루 아카이브",
  "블루아카",
  "명조",
  "승리의 여신: 니케",
  "니케",
  "하이큐!!",
  "하이큐",
  "프로젝트 세카이",
  "프세카",
  "앙스타",
  "앙상블 스타즈",
  "주술회전",
  "귀멸의 칼날",
  "프리렌",
  "보컬로이드",
  "젠레스 존 제로",
  "체인소맨",
];

export function parseTeamTweetText(
  rawInput: string,
  events: CosEvent[]
): ParsedTeamDraft {
  const text = rawInput.trim();

  // Preserve only a canonical public status address, not tracking parameters.
  const source = text.match(/https?:\/\/(?:(?:www|mobile)\.)?(?:x\.com|twitter\.com)\/([\w]{1,15}|i\/web)\/status(?:es)?\/(\d{1,20})(?!\w)/i);
  const sourceXUrl = source ? "https://x.com/" + source[1] + "/status/" + source[2] : "";
  const openChatUrl = text.match(/https?:\/\/open\.kakao\.com\/[^\s]+/i)?.[0] ?? "";

  const aliases: [RegExp, string][] = [
    [/서코|서울코믹|코믹월드\s*일산|일산코믹/, "서코"],
    [/일페|일러스타/, "일페"],
    [/부코|부산코믹|코믹월드\s*부산/, "부코"],
    [/수원코믹|코믹월드\s*수원/, "수원코믹"],
    [/청주코믹|코믹월드\s*청주|오스코/, "청주코믹"],
    [/디쿠/, "디쿠"], [/플엑|플레이엑스포/, "플엑"], [/AGF/i, "AGF"],
  ];
  const plain = text.replace(/https?:\/\/\S+/gi, "");
  const alias = aliases.find(([pattern]) => pattern.test(plain))?.[1];
  const explicit = plain.match(/(20\d{2})(?:[-./]|년\s*)(\d{1,2})(?:[-./]|월\s*)(\d{1,2})(?!\d)/);
  const monthDay = plain.match(/(?<!\d)(\d{1,2})(?:월\s*|[/.])(\d{1,2})(?!\d)/);
  const month = explicit?.[2] ?? monthDay?.[1] ?? plain.match(/(\d{1,2})월/)?.[1];
  const day = explicit?.[3] ?? monthDay?.[2];
  const suffix = month && day ? "-" + month.padStart(2, "0") + "-" + day.padStart(2, "0") : "";
  const weekday = plain.match(/([일월화수목금토])요일|\(([일월화수목금토])\)/);
  const dayIndex = weekday ? "일월화수목금토".indexOf(weekday[1] ?? weekday[2]) : -1;
  const candidates = events.flatMap(event => {
    if (!alias || !event.shortName.endsWith(" " + alias)) return [];
    const dates = [];
    for (let t = Date.parse(event.startDate); t <= Date.parse(event.endDate); t += 86400000) {
      const stamp = new Date(t);
      const date = stamp.toISOString().slice(0, 10);
      if (explicit && !date.startsWith(explicit[1])) continue;
      if (month && Number(month) !== Number(date.slice(5, 7))) continue;
      if (suffix && !date.endsWith(suffix)) continue;
      if (dayIndex >= 0 && stamp.getUTCDay() !== dayIndex) continue;
      dates.push(date);
    }
    return dates.length ? [{ event, dates }] : [];
  });
  // Multiple editions or a contradictory weekday require an explicit choice.
  const selected = candidates.length === 1 ? candidates[0] : undefined;
  const matchedEvent = selected?.event;

  // Detect purpose
  let purpose: "event" | "studio" | "outdoor" = "event";
  if (!matchedEvent && /스튜디오|대관|호리존/.test(text)) {
    purpose = "studio";
  } else if (/야외|로케|공원/.test(text) && !matchedEvent) {
    purpose = "outdoor";
  }

  // Detect genre
  let genre = "";
  const bracketMatch = text.match(/\[([^\]\n]{2,20})\]/);
  for (const g of KNOWN_GENRES) {
    if (text.includes(g)) {
      genre =
        g === "스타레일"
          ? "붕괴: 스타레일"
          : g === "블루아카"
          ? "블루 아카이브"
          : g === "프세카"
          ? "프로젝트 세카이"
          : g === "하이큐"
          ? "하이큐!!"
          : g;
      break;
    }
  }
  if (!genre && bracketMatch) {
    genre = bracketMatch[1].replace(/팀코|모집|구인/g, "").trim();
  }
  if (!genre) genre = "서브컬처";

  const ageLimit = /(?<!미)성인\s*(?:만|한정)|20\+/.test(plain) ? "adult_only" : "all";
  // Never silently roll a past date forward a year.
  const targetDate = selected
    ? (selected.dates.length === 1 ? selected.dates[0] : "")
    : explicit && !alias ? explicit[1] + suffix : "";

  let region = matchedEvent?.venue ?? "";
  if (!matchedEvent) {
    if (/홍대|합정|마포/.test(plain)) region = "서울 마포구 (홍대/합정)";
    else if (/강남|성수|건대/.test(plain)) region = "서울 강남/성수권";
    else if (/부산|벡스코/.test(plain)) region = "부산/경남 (벡스코)";
    else if (/대전|디쿠/.test(plain)) region = "충청/대전 (DCC)";
  }

  const slots: ParsedTeamDraft["slots"] = [];
  const lines = text.split(/\r?\n/);
  const closed = /(?:확정|마감|완료|내정|취소|구했|구인\s*끝|본인|모집장)/;
  const vacancy = /(?:공석|빈자리|모집(?:중)?|구인|구함|구합니다|모십니다)/;
  const cancelled = /(?:전체|팀코|팀원|전원)\s*(?:모집\s*)?(?:마감|종료|취소|완료)(?!일)|^\s*[[（(]?(?:모집\s*|구인\s*)?(?:마감|취소|완료)[\]）)]?(?:\s|$)/m.test(plain);
  const byName = new Map<string, ParsedTeamDraft["slots"][number]>();
  function addSlot(name: string, filled: boolean) {
    const characterName = name.replace(/^[-•*·\d.)\s]+/, "").replace(/\([^()]*\)/g, "").trim();
    if (!characterName || characterName.length > 20 || /https?:|팀코|마감|취소|없음|없습니다|^[xX-]$/.test(characterName)) return;
    const roleType = /진사|사진사/.test(characterName) ? "photographer" :
      /서포터|짐꾼/.test(characterName) ? "supporter" : "cosplayer";
    if (byName.has(characterName) && !filled) return;
    byName.set(characterName, { characterName, roleType, status: filled ? "filled" : "open" });
  }

  // Only explicit labels or invitations can propose a vacancy.
  for (const line of plain.split(/\r?\n/)) {
    const label = line.trim().match(/^(공석|빈자리|모집|구인|구함|확정|완료|내정|마감)\s*[:：]\s*/);
    for (const item of line.trim().slice(label?.[0].length ?? 0).split(/[,/·&]/)) {
      const state = item.match(/([^()]+?)\s*\(([^)]+)\)/);
      if (state && (closed.test(state[2]) || vacancy.test(state[2]))) {
        addSlot(state[1], closed.test(item) || closed.test(label?.[1] ?? ""));
      } else if (label) {
        addSlot(item.replace(/(?:확정|완료|마감|취소|모집중|구인|구함)\s*$/, ""), closed.test(label[1]) || closed.test(item));
      } else {
        const role = item.match(/(진사|사진사|서포터)(?:님)?\s*(?:\d+명\s*)?(확정|마감|완료|구인|공석|모집|구함|구합니다|모십니다)/);
        if (role) addSlot(role[1], closed.test(item));
      }
    }
  }
  if (!cancelled) slots.push(...byName.values());

  // Build concise title from first non-empty non-URL line
  const firstMeaningfulLine =
    lines.find(
      (l) => l.trim().length >= 6 && !/^https?:\/\//.test(l.trim()) && !/^#/.test(l.trim())
    ) || `${matchedEvent ? matchedEvent.shortName + " " : ""}[${genre}] 팀코 모집합니다`;

  const title = firstMeaningfulLine.replace(/#\S+/g, "").trim().slice(0, 65);

  const cleanedDesc = text
    .replace(/https?:\/\/(?:(?:www|mobile)\.)?(?:x\.com|twitter\.com)\/[^\s]+/gi, "")
    .trim();

  return {
    title,
    genre,
    eventId: matchedEvent ? matchedEvent.id : "none",
    purpose,
    targetDate,
    region,
    ageLimit,
    openChatUrl,
    description: cleanedDesc || "X(트위터) 모집 원문에서 간편 등록된 팀코입니다.",
    slots,
    sourceXUrl,
  };
}

export function selectDraftEvent(draft: ParsedTeamDraft, event: CosEvent | undefined, today: string): ParsedTeamDraft {
  return {
    ...draft, eventId: event?.id ?? "none", purpose: event ? "event" : "studio",
    targetDate: event ? (event.startDate > today ? event.startDate : today) : "",
    region: event?.venue ?? "",
  };
}

export function parsePromoTweetText(rawInput: string, profile?: Pick<CosUser, "nickname" | "ageGroup" | "xHandle"> | null): ParsedPromoDraft {
  const text = rawInput.trim();

  const roles: ActivityRole[] = [];
  if (/메쿠|메이크업/.test(text)) roles.push("makeup");
  if (/진사|사진사|촬영/.test(text)) roles.push("photo");
  if (/가발|위그/.test(text)) roles.push("wig");
  if (/수주|소품|갑주|제작/.test(text)) roles.push("craft");
  if (/구경러/.test(text) && !/구경러(?:도|분들?)?\s*(?:환영|모집|찾)/.test(text)) {
    roles.splice(0, roles.length, "spectator");
  } else if (roles.length === 0 || /코스어|트친소|코스친소|즐코|퀄코/.test(text)) {
    roles.unshift("cosplayer");
  }

  const mainGenres: string[] = [];
  for (const g of KNOWN_GENRES) {
    if (text.includes(g)) {
      const normalized =
        g === "스타레일"
          ? "붕괴: 스타레일"
          : g === "블루아카"
          ? "블루 아카이브"
          : g === "프세카"
          ? "프로젝트 세카이"
          : g === "하이큐"
          ? "하이큐!!"
          : g;
      if (!mainGenres.includes(normalized)) mainGenres.push(normalized);
    }
  }
  if (mainGenres.length === 0) mainGenres.push("서브컬처 종합");

  let region = "서울/수도권";
  if (/부산|경남|부코/.test(text)) region = "부산/경남";
  else if (/대전|충청|디쿠/.test(text)) region = "충청/대전";
  else if (/대구|경북/.test(text)) region = "대구/경북";

  // The user's age must come from the profile or an explicit selection.
  const ageGroup = profile?.ageGroup ?? "";

  const playStyle: ParsedPromoDraft["playStyle"] = /퀄코|싱크/.test(text)
    ? "퀄코·싱크 중심"
    : /즐코/.test(text)
    ? "즐코 위주"
    : "즐코·퀄코 밸런스";

  const hashTags = Array.from(text.matchAll(/#([가-힣A-Za-z0-9_]{2,16})/g)).map(
    (m) => m[1]
  );
  const socialTags =
    hashTags.length > 0
      ? hashTags.slice(0, 4)
      : ["흔적 남기면 맞팔", "행사 교류 환영"];

  const firstLine =
    text
      .split(/\r?\n/)
      .find((l) => l.trim().length > 4 && !/^https?:\/\//.test(l.trim())) ||
    "함께 행사·촬영 즐길 코스 트친 찾습니다!";

  return {
    nickname: profile?.nickname ?? "",
    xHandle: profile?.xHandle ?? "",
    roles,
    mainGenres,
    region,
    ageGroup,
    playStyle,
    socialTags,
    headline: firstLine.replace(/#\S+/g, "").trim().slice(0, 60),
    bio: text.slice(0, 220),
  };
}
