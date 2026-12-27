export type ProCategory = "makeup" | "photo" | "wig" | "craft";

export type ActivityRole = "cosplayer" | ProCategory | "spectator";

export type VisibilityMode = "public" | "members_only";

export type AgeGroup = "adult" | "minor";

export type SlotRoleType = "cosplayer" | "photographer" | "supporter";

export type SlotStatus = "open" | "pending" | "filled";

export type CommunityBoardType = "free" | "gallery" | "tips" | "review";

export interface UserTendency {
  playStyle: "즐코 위주" | "퀄코·싱크 중심" | "즐코·퀄코 밸런스";
  socialTags: string[];
  avoidNotes: string;
  headline: string;
}

export interface MannerBadgeCount {
  label: string;
  count: number;
}

export interface CosUser {
  onboardingCompleted?: boolean;
  id: string;
  handle: string;
  nickname: string;
  avatarUrl?: string;
  coverUrl?: string;
  avatarGradient: string;
  avatarEmoji: string;
  bio: string;
  roles: ActivityRole[];
  mainGenres: string[];
  region: string;
  ageGroup: AgeGroup;
  xHandle?: string;
  xVerified: boolean;
  instaHandle?: string;
  openChatUrl?: string;
  mannerTemp: number;
  mannerBadges: MannerBadgeCount[];
  visibility: VisibilityMode;
  bumpedAt: string;
  tendency: UserTendency;
  showcasePhotos: {
    id?: string;
    title: string;
    genre: string;
    gradient: string;
    imageUrl?: string;
    caption: string;
    createdAt?: string;
  }[];
}

export interface CosEvent {
  verifiedAt?: string;
  fromSnapshot?: boolean;
  id: string;
  title: string;
  shortName: string;
  startDate: string;
  endDate: string;
  dateLabel: string;
  venue: string;
  region: string;
  accentGradient: string;
  tags: string[];
  organizer: string;
  officialUrl: string;
  ticketInfo: string;
  cosplayGuide: string;
}

export interface TeamSlot {
  id: string;
  characterName: string;
  roleType: SlotRoleType;
  status: SlotStatus;
  matchedHandle?: string;
  note?: string;
}

export interface TeamPost {
  sourceXId?: string;
  id: string;
  authorHandle: string;
  eventId?: string;
  title: string;
  genre: string;
  purpose: "event" | "studio" | "outdoor";
  targetDate: string;
  region: string;
  ageLimit: "all" | "adult_only";
  description: string;
  openChatUrl?: string;
  visibility: VisibilityMode;
  coverImage?: string;
  bannerGradient: string;
  createdAt: string;
  slots: TeamSlot[];
}

export interface PriceItem {
  name: string;
  price: string;
  detail?: string;
}

export interface ProProfile {
  ownerId?: string;
  shopName?: string;
  paused?: boolean;
  createdBy?: string;
  id: string;
  userHandle: string;
  category: ProCategory;
  title: string;
  summary: string;
  region: string;
  leadTime: string;
  basePriceLabel: string;
  coverImage?: string;
  priceItems: PriceItem[];
  portfolioSamples: {
    title: string;
    tag: string;
    gradient: string;
  }[];
  styleTags: string[];
  availableEventIds: string[];
  availableDatesLabel: string;
  isBoosted?: boolean;
  visibility: VisibilityMode;
}

export interface ClientRequest {
  id: string;
  authorHandle: string;
  category: ProCategory;
  eventId?: string;
  title: string;
  genreCharacter: string;
  targetDate: string;
  region: string;
  budgetText: string;
  description: string;
  status: "open" | "closed";
  createdAt: string;
}

export interface CommunityComment {
  sentAt?: string;
  id: string;
  authorHandle: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  hasMoreComments?: boolean;
  commentCount?: number;
  id: string;
  authorHandle: string;
  board: CommunityBoardType;
  title: string;
  content: string;
  tags: string[];
  thumbnailGradient?: string;
  thumbnailLabel?: string;
  imageUrl?: string;
  imageUrls?: string[];
  likeCount: number;
  likedByMe?: boolean;
  repostCount?: number;
  repostedByMe?: boolean;
  bookmarkedByMe?: boolean;
  visibility: VisibilityMode;
  createdAt: string;
  comments: CommunityComment[];
}

export interface ChatMessage {
  sentAt?: string;
  id: string;
  senderHandle: string;
  body: string;
  imageUrl?: string;
  isApplicationForm?: boolean;
  createdAt: string;
}

export interface ChatRoom {
  lastMessageAt?: string;
  hasEarlier?: boolean;
  id: string;
  contextType: "team" | "pro" | "request" | "promo";
  contextTitle: string;
  contextLink: string;
  partnerHandle: string;
  openChatUrl?: string;
  matchConfirmed: boolean;
  reviewedByMe: boolean;
  messages: ChatMessage[];
}

export const PRO_CATEGORY_META: Record<
  ProCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
    accentBg: string;
    accentText: string;
    badgeClass: string;
  }
> = {
  makeup: {
    label: "메쿠사 (메이크업)",
    shortLabel: "메쿠사",
    description: "행사 현장·샵 코스프레 전문 메이크업 및 특수 분장",
    accentBg: "bg-indigo-600",
    accentText: "text-indigo-700 dark:text-indigo-300",
    badgeClass:
      "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800",
  },
  photo: {
    label: "사진사 (진사)",
    shortLabel: "사진사",
    description: "행사 스냅, 자연광·호리존 스튜디오, 야외 로케이션 촬영",
    accentBg: "bg-indigo-600",
    accentText: "text-indigo-700 dark:text-indigo-300",
    badgeClass:
      "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800",
  },
  wig: {
    label: "가발 세팅",
    shortLabel: "가발 세팅",
    description: "캐릭터 맞춤 커팅, 조형 세팅, 그라데이션 염색 및 수선",
    accentBg: "bg-indigo-600",
    accentText: "text-indigo-700 dark:text-indigo-300",
    badgeClass:
      "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
  },
  craft: {
    label: "의상·소품 수주",
    shortLabel: "의상·소품 수주",
    description: "맞춤 의상 제작, EVA 갑주·무기 조형, 3D 프린팅 소품",
    accentBg: "bg-indigo-600",
    accentText: "text-indigo-700 dark:text-indigo-300",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800",
  },
};

export const ROLE_LABEL_MAP: Record<ActivityRole, string> = {
  cosplayer: "코스어",
  spectator: "구경러",
  makeup: "메쿠사",
  photo: "사진사",
  wig: "가발 세팅사",
  craft: "의상·소품 수주사",
};

export const ROLE_OPTIONS = Object.keys(ROLE_LABEL_MAP) as ActivityRole[];

export function toggleActivityRole(current: ActivityRole[], role: ActivityRole): ActivityRole[] {
  if (role === "spectator") return ["spectator"];
  const active = current.filter((item) => item !== "spectator");
  if (!active.includes(role)) return [...active, role];
  return active.length > 1 ? active.filter((item) => item !== role) : active;
}

export const MANNER_KEYWORD_OPTIONS = [
  "시간 약속을 칼같이 지켜요",
  "소통이 빠르고 친절해요",
  "포트폴리오·싱크 퀄리티가 훌륭해요",
  "사전 준비와 조율이 꼼꼼해요",
  "현장 매너가 좋아서 또 함께하고 싶어요",
];
