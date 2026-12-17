import type { CosEvent, ActivityRole, SlotRoleType } from "./types";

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
  ageGroup: "adult" | "minor";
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

  // Extract X/Twitter URL if pasted
  const xUrlMatch = text.match(/https?:\/\/(?:x\.com|twitter\.com)\/[^\s]+/i);
  const sourceXUrl = xUrlMatch ? xUrlMatch[0] : "";

  // Extract Kakao open chat URL if pasted
  const openChatMatch = text.match(/https?:\/\/open\.kakao\.com\/[^\s]+/i);
  const openChatUrl = openChatMatch ? openChatMatch[0] : "";

  const aliases: [RegExp, string][] = [
    [/서코|서울코믹|코믹월드\s*일산/, "서코"],
    [/일페|일러스타/, "일페"],
    [/부코|부산코믹|코믹월드\s*부산/, "부코"],
    [/수원코믹|코믹월드\s*수원/, "수원코믹"],
    [/디쿠/, "디쿠"], [/플엑|플레이엑스포/, "플엑"], [/AGF/i, "AGF"],
  ];
  const alias = aliases.find(([pattern]) => pattern.test(text))?.[1];
  const explicit = text.match(/(20\d{2})[-./](\d{1,2})[-./](\d{1,2})/);
  const monthDay = text.match(/(\d{1,2})월\s*(\d{1,2})일|(\d{1,2})\/(\d{1,2})/);
  const month = explicit?.[2] ?? monthDay?.[1] ?? monthDay?.[3] ?? text.match(/(\d{1,2})월/)?.[1];
  const day = explicit?.[3] ?? monthDay?.[2] ?? monthDay?.[4];
  const suffix = month && day ? "-" + month.padStart(2, "0") + "-" + day.padStart(2, "0") : "";
  const matchedEvent = events.find(e => {
    if (!alias || !e.shortName.endsWith(" " + alias)) return false;
    if (!suffix) return !month || Number(e.startDate.slice(5, 7)) === Number(month);
    const date = (explicit?.[1] ?? e.startDate.slice(0, 4)) + suffix;
    return e.startDate <= date && date <= e.endDate;
  });

  // Detect purpose
  let purpose: "event" | "studio" | "outdoor" = "event";
  if (/스튜디오|대관|호리존/.test(text)) {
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

  // Detect age limit
  const ageLimit: "all" | "adult_only" =
    /성인만|성인 한정|성인한정|20\+|성인 우대/.test(text)
      ? "adult_only"
      : "all";

  const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const year = explicit?.[1] ?? matchedEvent?.startDate.slice(0, 4)
    ?? String(Number(today.slice(0, 4)) + Number(suffix < today.slice(4)));
  const targetDate = suffix ? year + suffix : matchedEvent
    ? (/일요일/.test(text) && new Date(matchedEvent.endDate).getUTCDay() === 0
      ? matchedEvent.endDate : matchedEvent.startDate)
    : "";

  // Detect region
  let region = matchedEvent
    ? `${matchedEvent.region} (${matchedEvent.venue})`
    : "서울/수도권";
  if (/홍대|합정|마포/.test(text)) region = "서울 마포구 (홍대/합정)";
  else if (/강남|성수|건대/.test(text)) region = "서울 강남/성수권";
  else if (/부산|벡스코/.test(text)) region = "부산/경남 (벡스코)";
  else if (/대전|디쿠/.test(text)) region = "충청/대전 (DCC)";

  // Extract character / photographer / supporter slots
  const slots: ParsedTeamDraft["slots"] = [];
  const seenNames = new Set<string>();

  const pushSlot = (
    name: string,
    roleType: SlotRoleType,
    status: "open" | "filled"
  ) => {
    const cleaned = name
      .replace(/^[-•*·\d.)\s]+/, "")
      .replace(/\(.*?\)/g, "")
      .replace(/공석|모집중|모집|구인|구함|확정|마감|완료|본인|모집장/g, "")
      .replace(/[:/]/g, "")
      .trim();
    if (!cleaned || cleaned.length > 20 || seenNames.has(cleaned)) return;
    seenNames.add(cleaned);
    slots.push({ characterName: cleaned, roleType, status });
  };

  // Pattern 1: explicit "캐릭터(공석/확정)" pairs
  const parenPattern =
    /([가-힣A-Za-z0-9\s]{1,14})\s*\(\s*(공석|모집|구인|구함|빈자리|확정|마감|완료|본인|모집장)\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = parenPattern.exec(text)) !== null) {
    const rawName = m[1].trim();
    const rawState = m[2];
    const isFilled = /확정|마감|완료|본인|모집장/.test(rawState);
    const role: SlotRoleType = /진사|사진/.test(rawName)
      ? "photographer"
      : /서포터|짐/.test(rawName)
      ? "supporter"
      : "cosplayer";
    pushSlot(rawName, role, isFilled ? "filled" : "open");
  }

  // Pattern 2: lines with "공석:" or "확정:"
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (/^(공석|모집|구함)\s*[:：]/.test(line.trim())) {
      const items = line
        .replace(/^(공석|모집|구함)\s*[:：]/, "")
        .split(/[,/·]/);
      items.forEach((item) => {
        const role: SlotRoleType = /진사|사진/.test(item)
          ? "photographer"
          : /서포터/.test(item)
          ? "supporter"
          : "cosplayer";
        pushSlot(item, role, "open");
      });
    } else if (/^(확정|완료|내정)\s*[:：]/.test(line.trim())) {
      const items = line
        .replace(/^(확정|완료|내정)\s*[:：]/, "")
        .split(/[,/·]/);
      items.forEach((item) => {
        const role: SlotRoleType = /진사|사진/.test(item)
          ? "photographer"
          : /서포터/.test(item)
          ? "supporter"
          : "cosplayer";
        pushSlot(item, role, "filled");
      });
    }
  }

  if (/진사|사진사/.test(text) && !slots.some((s) => s.roleType === "photographer")) {
    slots.push({
      characterName: "팀 전담 사진사",
      roleType: "photographer",
      status: "open",
    });
  }

  if (slots.length === 0) {
    slots.push(
      { characterName: "모집장 캐릭터", roleType: "cosplayer", status: "filled" },
      { characterName: "모집 캐릭터 1", roleType: "cosplayer", status: "open" },
      { characterName: "팀 전담 사진사", roleType: "photographer", status: "open" }
    );
  }

  // Build concise title from first non-empty non-URL line
  const firstMeaningfulLine =
    lines.find(
      (l) => l.trim().length >= 6 && !/^https?:\/\//.test(l.trim()) && !/^#/.test(l.trim())
    ) || `${matchedEvent ? matchedEvent.shortName + " " : ""}[${genre}] 팀코 모집합니다`;

  const title = firstMeaningfulLine.replace(/#\S+/g, "").trim().slice(0, 65);

  const cleanedDesc = text
    .replace(/https?:\/\/(?:x\.com|twitter\.com)\/[^\s]+/gi, "")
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

export function parsePromoTweetText(rawInput: string): ParsedPromoDraft {
  const text = rawInput.trim();

  const handleMatch = text.match(/@([a-zA-Z0-9_]{3,20})/);
  const xHandle = handleMatch ? `@${handleMatch[1]}` : "";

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

  const ageGroup: "adult" | "minor" = /미성년|학생|중부|고등|08|09|10/.test(text)
    ? "minor"
    : "adult";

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
    nickname: "",
    xHandle,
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
