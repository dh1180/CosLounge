"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  INITIAL_CHAT_ROOMS,
  INITIAL_CLIENT_REQUESTS,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_EVENTS,
  INITIAL_PRO_PROFILES,
  INITIAL_TEAM_POSTS,
  INITIAL_USERS,
} from "@/lib/mock-data";
import {
  ChatRoom,
  ClientRequest,
  CommunityBoardType,
  CommunityPost,
  CosEvent,
  CosUser,
  ProCategory,
  ProProfile,
  SlotStatus,
  TeamPost,
  TeamSlot,
  VisibilityMode,
} from "@/lib/types";

export interface ApplicationModalTarget {
  contextType: "team" | "pro" | "request" | "promo";
  contextTitle: string;
  contextLink: string;
  partnerHandle: string;
  presetRoleOrOption?: string;
  openChatUrl?: string;
}

interface CosMeetContextValue {
  isLoggedIn: boolean;
  currentUser: CosUser | null;
  loginWithProvider: (provider: "x" | "kakao" | "google") => void;
  logout: () => void;
  isLoginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;

  darkMode: boolean;
  toggleDarkMode: () => void;

  events: CosEvent[];
  isSyncingEvents: boolean;
  eventsSyncedAt: string | null;
  syncOfficialEvents: (silent?: boolean) => Promise<void>;
  users: CosUser[];
  teamPosts: TeamPost[];
  proProfiles: ProProfile[];
  clientRequests: ClientRequest[];
  communityPosts: CommunityPost[];
  chatRooms: ChatRoom[];

  getUserByHandle: (handle: string) => CosUser | undefined;
  cycleSlotStatus: (teamPostId: string, slotId: string) => void;
  createTeamPost: (input: {
    title: string;
    genre: string;
    eventId?: string;
    purpose: "event" | "studio" | "outdoor";
    targetDate: string;
    region: string;
    ageLimit: "all" | "adult_only";
    visibility: VisibilityMode;
    openChatUrl?: string;
    description: string;
    slots: Omit<TeamSlot, "id">[];
  }) => string;

  createProProfile: (input: {
    category: ProCategory;
    nickname: string;
    handle: string;
    xHandle?: string;
    openChatUrl?: string;
    title: string;
    summary: string;
    region: string;
    leadTime: string;
    basePriceLabel: string;
    priceItems: { name: string; price: string; detail?: string }[];
    styleTags: string[];
    availableEventIds: string[];
    availableDatesLabel: string;
  }) => void;

  updateProProfile: (
    proId: string,
    patch: {
      title: string;
      summary: string;
      region: string;
      leadTime: string;
      basePriceLabel: string;
      priceItems: { name: string; price: string; detail?: string }[];
      styleTags: string[];
      availableEventIds: string[];
      availableDatesLabel: string;
    }
  ) => void;

  upsertPromoProfile: (input: {
    handle: string;
    nickname: string;
    xHandle?: string;
    roles: ("cosplayer" | ProCategory)[];
    mainGenres: string[];
    region: string;
    ageGroup: "adult" | "minor";
    playStyle: "즐코 위주" | "퀄코·싱크 중심" | "즐코·퀄코 밸런스";
    socialTags: string[];
    headline: string;
    bio: string;
    visibility: VisibilityMode;
  }) => void;

  createClientRequest: (input: {
    category: ProCategory;
    eventId?: string;
    title: string;
    genreCharacter: string;
    targetDate: string;
    region: string;
    budgetText: string;
    description: string;
  }) => void;

  createCommunityPost: (input: {
    board: CommunityBoardType;
    title: string;
    content: string;
    tags: string[];
    imageUrls?: string[];
    visibility: VisibilityMode;
  }) => void;
  toggleCommunityLike: (postId: string) => void;
  toggleCommunityRepost: (postId: string) => void;
  toggleCommunityBookmark: (postId: string) => void;
  addCommunityComment: (postId: string, body: string) => void;

  addUserPortfolioPhoto: (
    handle: string,
    photo: {
      title: string;
      genre: string;
      caption: string;
      imageUrl: string;
    }
  ) => void;
  removeUserPortfolioPhoto: (handle: string, photoIndex: number) => void;

  bumpUserPromo: (handle: string) => void;
  updateUserVisibility: (handle: string, visibility: VisibilityMode) => void;
  updateUserAvatar: (handle: string, avatarUrl: string) => void;

  applicationTarget: ApplicationModalTarget | null;
  openApplicationModal: (target: ApplicationModalTarget) => void;
  closeApplicationModal: () => void;
  submitApplication: (formSummary: string) => string;

  sendChatMessage: (roomId: string, body: string) => void;
  confirmChatMatch: (roomId: string) => void;
  submitMannerReview: (roomId: string, keywords: string[]) => void;

  toast: string | null;
  showToast: (msg: string) => void;
}

const CosMeetContext = createContext<CosMeetContextValue | null>(null);

export function CosMeetProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [events, setEvents] = useState<CosEvent[]>(INITIAL_EVENTS);
  const [isSyncingEvents, setIsSyncingEvents] = useState(false);
  const [eventsSyncedAt, setEventsSyncedAt] = useState<string | null>(null);
  const [users, setUsers] = useState<CosUser[]>(INITIAL_USERS);
  const [teamPosts, setTeamPosts] = useState<TeamPost[]>(INITIAL_TEAM_POSTS);
  const [proProfiles, setProProfiles] = useState<ProProfile[]>(
    INITIAL_PRO_PROFILES
  );
  const [clientRequests, setClientRequests] = useState<ClientRequest[]>(
    INITIAL_CLIENT_REQUESTS
  );
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(
    INITIAL_COMMUNITY_POSTS
  );
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>(INITIAL_CHAT_ROOMS);

  const [applicationTarget, setApplicationTarget] =
    useState<ApplicationModalTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const syncOfficialEvents = async (silent = false) => {
    setIsSyncingEvents(true);
    try {
      const res = await fetch("/api/events");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.events) && data.events.length > 0) {
          setEvents(data.events);
          setEventsSyncedAt(data.syncedAt || new Date().toISOString());
          if (!silent) {
            showToast(
              `공식 행사 일정 ${data.events.length}건이 최신 상태로 동기화되었습니다.`
            );
          }
        }
      }
    } catch {
      if (!silent) {
        showToast("공식 사이트 연결이 지연되어 기본 일정으로 표시됩니다.");
      }
    } finally {
      setIsSyncingEvents(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/events")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          !cancelled &&
          data &&
          Array.isArray(data.events) &&
          data.events.length > 0
        ) {
          setEvents(data.events);
          setEventsSyncedAt(data.syncedAt || new Date().toISOString());
        }
      })
      .catch(() => {
        // Fallback silently to INITIAL_EVENTS
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentUser = isLoggedIn
    ? users.find((u) => u.handle === "yuna_cos") ?? users[0]
    : null;

  const loginWithProvider = (provider: "x" | "kakao" | "google") => {
    setIsLoggedIn(true);
    setLoginModalOpen(false);
    const label =
      provider === "x"
        ? "X(트위터) 연동"
        : provider === "kakao"
        ? "카카오"
        : "Google";
    showToast(`${label} 계정으로 로그인되었습니다 (@yuna_cos)`);
  };

  const logout = () => {
    setIsLoggedIn(false);
    showToast("비회원 열람 모드로 전환되었습니다 (회원 공개 글이 잠금 표시됩니다)");
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const getUserByHandle = (handle: string) => {
    const normalized = handle.replace(/^@/, "").toLowerCase();
    return users.find((u) => u.handle.toLowerCase() === normalized);
  };

  const cycleSlotStatus = (teamPostId: string, slotId: string) => {
    const order: SlotStatus[] = ["open", "pending", "filled"];
    setTeamPosts((prev) =>
      prev.map((post) => {
        if (post.id !== teamPostId) return post;
        return {
          ...post,
          slots: post.slots.map((slot) => {
            if (slot.id !== slotId) return slot;
            const next = order[(order.indexOf(slot.status) + 1) % order.length];
            return {
              ...slot,
              status: next,
              matchedHandle:
                next === "filled"
                  ? slot.matchedHandle || currentUser?.handle || "cos_guest"
                  : undefined,
            };
          }),
        };
      })
    );
    showToast("슬롯 모집 상태가 업데이트되었습니다.");
  };

  const createTeamPost: CosMeetContextValue["createTeamPost"] = (input) => {
    const newId = `tp-${Date.now()}`;
    const gradients = [
      "from-violet-600 via-fuchsia-500 to-rose-500",
      "from-indigo-600 via-blue-500 to-cyan-500",
      "from-emerald-500 via-teal-500 to-sky-500",
    ];
    const newPost: TeamPost = {
      id: newId,
      authorHandle: currentUser?.handle ?? "yuna_cos",
      eventId: input.eventId || undefined,
      title: input.title,
      genre: input.genre,
      purpose: input.purpose,
      targetDate: input.targetDate,
      region: input.region,
      ageLimit: input.ageLimit,
      description: input.description,
      openChatUrl: input.openChatUrl || undefined,
      visibility: input.visibility,
      bannerGradient: gradients[teamPosts.length % gradients.length],
      createdAt: "방금 전",
      slots: input.slots.map((s, idx) => ({
        ...s,
        id: `sl-new-${Date.now()}-${idx}`,
      })),
    };
    setTeamPosts((prev) => [newPost, ...prev]);
    showToast("새 팀코 모집글과 캐릭터 슬롯이 등록되었습니다!");
    return newId;
  };

  const createProProfile: CosMeetContextValue["createProProfile"] = (input) => {
    const normalizedHandle = input.handle
      .replace(/^@/, "")
      .replace(/[^a-zA-Z0-9_]/g, "")
      .toLowerCase() || `pro_${Date.now()}`;

    setUsers((prev) => {
      const exists = prev.find((u) => u.handle === normalizedHandle);
      if (exists) {
        const mergedRoles = exists.roles.includes(input.category)
          ? exists.roles
          : [...exists.roles, input.category];
        return prev.map((u) =>
          u.handle === normalizedHandle
            ? {
                ...u,
                nickname: input.nickname || u.nickname,
                roles: mergedRoles,
                xHandle: input.xHandle || u.xHandle,
                openChatUrl: input.openChatUrl || u.openChatUrl,
              }
            : u
        );
      }
      const newUser: CosUser = {
        id: `u-pro-${Date.now()}`,
        handle: normalizedHandle,
        nickname: input.nickname,
        avatarGradient: "from-rose-500 to-indigo-500",
        avatarEmoji: "✦",
        bio: input.summary,
        roles: [input.category],
        mainGenres: ["서브컬처 종합"],
        region: input.region,
        ageGroup: "adult",
        xHandle: input.xHandle || undefined,
        xVerified: Boolean(input.xHandle),
        openChatUrl: input.openChatUrl || undefined,
        mannerTemp: 36.5,
        mannerBadges: [{ label: "신규 등록 작업자", count: 1 }],
        visibility: "public",
        bumpedAt: "방금 전",
        tendency: {
          playStyle: "퀄코·싱크 중심",
          socialTags: input.styleTags.slice(0, 3),
          avoidNotes: "사전 일정 확인 및 예약 안내를 참고해 주세요.",
          headline: input.title,
        },
        showcasePhotos: [],
      };
      return [newUser, ...prev];
    });

    const newProfile: ProProfile = {
      id: `pro-${Date.now()}`,
      userHandle: normalizedHandle,
      category: input.category,
      title: input.title,
      summary: input.summary,
      region: input.region,
      leadTime: input.leadTime,
      basePriceLabel: input.basePriceLabel,
      coverImage: `/images/pro-${input.category}.jpg`,
      priceItems: input.priceItems,
      portfolioSamples: [
        {
          title: `${input.nickname} 대표 포트폴리오`,
          tag: "NEW",
          gradient: "from-rose-500 to-pink-500",
        },
        {
          title: input.priceItems[0]?.name || "맞춤 작업 샘플",
          tag: input.styleTags[0] || "추천",
          gradient: "from-indigo-500 to-violet-500",
        },
      ],
      styleTags: input.styleTags,
      availableEventIds: input.availableEventIds,
      availableDatesLabel: input.availableDatesLabel,
      isBoosted: true,
      visibility: "public",
    };

    setProProfiles((prev) => [newProfile, ...prev]);
    showToast("작업자 프로필이 등록되었습니다!");
  };

  const updateProProfile: CosMeetContextValue["updateProProfile"] = (
    proId,
    patch
  ) => {
    setProProfiles((prev) =>
      prev.map((pro) =>
        pro.id === proId
          ? {
              ...pro,
              title: patch.title,
              summary: patch.summary,
              region: patch.region,
              leadTime: patch.leadTime,
              basePriceLabel: patch.basePriceLabel,
              priceItems: patch.priceItems,
              styleTags: patch.styleTags,
              availableEventIds: patch.availableEventIds,
              availableDatesLabel: patch.availableDatesLabel,
            }
          : pro
      )
    );
    showToast("작업자 프로필과 예약 가능 일정이 수정되었습니다.");
  };

  const upsertPromoProfile: CosMeetContextValue["upsertPromoProfile"] = (
    input
  ) => {
    const cleanHandle =
      input.handle.replace(/^@/, "").replace(/[^a-zA-Z0-9_]/g, "").toLowerCase() ||
      currentUser?.handle ||
      "yuna_cos";

    setUsers((prev) => {
      const existing = prev.find((u) => u.handle === cleanHandle);
      if (existing) {
        const updated: CosUser = {
          ...existing,
          nickname: input.nickname || existing.nickname,
          xHandle: input.xHandle || existing.xHandle,
          roles: input.roles.length > 0 ? input.roles : existing.roles,
          mainGenres:
            input.mainGenres.length > 0 ? input.mainGenres : existing.mainGenres,
          region: input.region || existing.region,
          ageGroup: input.ageGroup,
          visibility: input.visibility,
          bio: input.bio || existing.bio,
          bumpedAt: "방금 전 등록",
          tendency: {
            ...existing.tendency,
            playStyle: input.playStyle,
            socialTags:
              input.socialTags.length > 0
                ? input.socialTags
                : existing.tendency.socialTags,
            headline: input.headline || existing.tendency.headline,
          },
        };
        return [updated, ...prev.filter((u) => u.handle !== cleanHandle)];
      }
      const created: CosUser = {
        id: `u-promo-${Date.now()}`,
        handle: cleanHandle,
        nickname: input.nickname || cleanHandle,
        avatarGradient: "from-pink-500 to-rose-500",
        avatarEmoji: "✦",
        bio: input.bio,
        roles: input.roles.length > 0 ? input.roles : ["cosplayer"],
        mainGenres:
          input.mainGenres.length > 0 ? input.mainGenres : ["서브컬처"],
        region: input.region,
        ageGroup: input.ageGroup,
        xHandle: input.xHandle || undefined,
        xVerified: Boolean(input.xHandle),
        mannerTemp: 36.5,
        mannerBadges: [{ label: "소통이 빠르고 친절해요", count: 1 }],
        visibility: input.visibility,
        bumpedAt: "방금 전 등록",
        tendency: {
          playStyle: input.playStyle,
          socialTags: input.socialTags,
          avoidNotes: "서로 예의를 지키며 즐겁게 교류해요!",
          headline: input.headline,
        },
        showcasePhotos: [],
      };
      return [created, ...prev];
    });
    showToast("X 트친소 텍스트로 코스친소 프로필 카드가 10초 만에 등록되었습니다!");
  };

  const createClientRequest: CosMeetContextValue["createClientRequest"] = (
    input
  ) => {
    const newReq: ClientRequest = {
      id: `req-${Date.now()}`,
      authorHandle: currentUser?.handle ?? "yuna_cos",
      category: input.category,
      eventId: input.eventId || undefined,
      title: input.title,
      genreCharacter: input.genreCharacter,
      targetDate: input.targetDate,
      region: input.region,
      budgetText: input.budgetText,
      description: input.description,
      status: "open",
      createdAt: "방금 전",
    };
    setClientRequests((prev) => [newReq, ...prev]);
    showToast("구인 게시글이 등록되었습니다!");
  };

  const createCommunityPost: CosMeetContextValue["createCommunityPost"] = (
    input
  ) => {
    const newPost: CommunityPost = {
      id: `cm-${Date.now()}`,
      authorHandle: currentUser?.handle ?? "yuna_cos",
      board: input.board,
      title: input.title,
      content: input.content,
      tags: input.tags,
      thumbnailGradient:
        input.board === "gallery"
          ? "from-violet-600 via-fuchsia-500 to-pink-400"
          : undefined,
      thumbnailLabel: input.board === "gallery" ? "COSPLAY SNAP" : undefined,
      imageUrl: input.imageUrls?.[0],
      imageUrls: input.imageUrls && input.imageUrls.length > 0 ? input.imageUrls : undefined,
      likeCount: 0,
      likedByMe: false,
      repostCount: 0,
      repostedByMe: false,
      bookmarkedByMe: false,
      visibility: input.visibility,
      createdAt: "방금 전",
      comments: [],
    };
    setCommunityPosts((prev) => [newPost, ...prev]);
    showToast("타임라인에 새 글이 게시되었습니다.");
  };

  const toggleCommunityLike = (postId: string) => {
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextLiked = !p.likedByMe;
        return {
          ...p,
          likedByMe: nextLiked,
          likeCount: nextLiked ? p.likeCount + 1 : Math.max(0, p.likeCount - 1),
        };
      })
    );
  };

  const toggleCommunityRepost = (postId: string) => {
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextReposted = !p.repostedByMe;
        const base = p.repostCount ?? 0;
        return {
          ...p,
          repostedByMe: nextReposted,
          repostCount: nextReposted ? base + 1 : Math.max(0, base - 1),
        };
      })
    );
  };

  const toggleCommunityBookmark = (postId: string) => {
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextSaved = !p.bookmarkedByMe;
        return { ...p, bookmarkedByMe: nextSaved };
      })
    );
    showToast("북마크 상태가 변경되었습니다.");
  };

  const addUserPortfolioPhoto: CosMeetContextValue["addUserPortfolioPhoto"] = (
    handle,
    photo
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== handle) return u;
        return {
          ...u,
          showcasePhotos: [
            {
              id: `sp-${Date.now()}`,
              title: photo.title,
              genre: photo.genre,
              caption: photo.caption,
              imageUrl: photo.imageUrl,
              gradient: "from-rose-500 to-pink-500",
              createdAt: "방금 전",
            },
            ...u.showcasePhotos,
          ],
        };
      })
    );
    showToast("프로필 포트폴리오에 새 작업물·사진이 등록되었습니다.");
  };

  const removeUserPortfolioPhoto = (handle: string, photoIndex: number) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== handle) return u;
        return {
          ...u,
          showcasePhotos: u.showcasePhotos.filter((_, idx) => idx !== photoIndex),
        };
      })
    );
    showToast("포트폴리오에서 사진이 삭제되었습니다.");
  };

  const addCommunityComment = (postId: string, body: string) => {
    if (!isLoggedIn || !currentUser) {
      setLoginModalOpen(true);
      return;
    }
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: [
            ...p.comments,
            {
              id: `c-${Date.now()}`,
              authorHandle: currentUser.handle,
              body,
              createdAt: "방금 전",
            },
          ],
        };
      })
    );
  };

  const bumpUserPromo = (handle: string) => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    setUsers((prev) => {
      const target = prev.find((u) => u.handle === handle);
      if (!target) return prev;
      const updated = { ...target, bumpedAt: "방금 전 끌올됨" };
      return [updated, ...prev.filter((u) => u.handle !== handle)];
    });
    showToast("내 계정 홍보(코스친소) 카드가 최상단으로 끌올되었습니다!");
  };

  const updateUserVisibility = (handle: string, visibility: VisibilityMode) => {
    setUsers((prev) =>
      prev.map((u) => (u.handle === handle ? { ...u, visibility } : u))
    );
    showToast(
      visibility === "public"
        ? "프로필이 전체 공개(검색·링크 미리보기 허용)로 변경되었습니다."
        : "프로필이 로그인 회원 전용 공개로 변경되었습니다."
    );
  };

  const updateUserAvatar = (handle: string, avatarUrl: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.handle === handle ? { ...u, avatarUrl } : u))
    );
    showToast("프로필 사진이 변경되었습니다.");
  };

  const openApplicationModal = (target: ApplicationModalTarget) => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    setApplicationTarget(target);
  };

  const closeApplicationModal = () => setApplicationTarget(null);

  const submitApplication = (formSummary: string) => {
    if (!applicationTarget || !currentUser) return "";
    const existing = chatRooms.find(
      (r) =>
        r.partnerHandle === applicationTarget.partnerHandle &&
        r.contextTitle === applicationTarget.contextTitle
    );
    const nowLabel = new Date().toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (existing) {
      setChatRooms((prev) =>
        prev.map((r) =>
          r.id === existing.id
            ? {
                ...r,
                messages: [
                  ...r.messages,
                  {
                    id: `m-${Date.now()}`,
                    senderHandle: currentUser.handle,
                    body: formSummary,
                    isApplicationForm: true,
                    createdAt: nowLabel,
                  },
                ],
              }
            : r
        )
      );
      setApplicationTarget(null);
      showToast("1:1 채팅방으로 지원/의뢰서가 전송되었습니다!");
      return existing.id;
    }

    const newRoomId = `room-${Date.now()}`;
    const newRoom: ChatRoom = {
      id: newRoomId,
      contextType: applicationTarget.contextType,
      contextTitle: applicationTarget.contextTitle,
      contextLink: applicationTarget.contextLink,
      partnerHandle: applicationTarget.partnerHandle,
      openChatUrl: applicationTarget.openChatUrl,
      matchConfirmed: false,
      reviewedByMe: false,
      messages: [
        {
          id: `m-${Date.now()}`,
          senderHandle: currentUser.handle,
          body: formSummary,
          isApplicationForm: true,
          createdAt: nowLabel,
        },
      ],
    };
    setChatRooms((prev) => [newRoom, ...prev]);
    setApplicationTarget(null);
    showToast("새 1:1 채팅방이 열리고 지원/의뢰서가 전달되었습니다!");
    return newRoomId;
  };

  const sendChatMessage = (roomId: string, body: string) => {
    if (!currentUser || !body.trim()) return;
    const nowLabel = new Date().toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setChatRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              messages: [
                ...r.messages,
                {
                  id: `m-${Date.now()}`,
                  senderHandle: currentUser.handle,
                  body: body.trim(),
                  createdAt: nowLabel,
                },
              ],
            }
          : r
      )
    );
  };

  const confirmChatMatch = (roomId: string) => {
    setChatRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, matchConfirmed: true } : r))
    );
    showToast("매칭이 확정되었습니다! 일정 완료 후 매너 키워드 후기를 남길 수 있어요.");
  };

  const submitMannerReview = (roomId: string, keywords: string[]) => {
    const room = chatRooms.find((r) => r.id === roomId);
    if (!room || keywords.length === 0) return;

    setChatRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, reviewedByMe: true } : r))
    );

    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== room.partnerHandle) return u;
        const nextBadges = [...u.mannerBadges];
        keywords.forEach((kw) => {
          const found = nextBadges.find((b) => b.label === kw);
          if (found) {
            found.count += 1;
          } else {
            nextBadges.push({ label: kw, count: 1 });
          }
        });
        const delta = Number((keywords.length * 0.2).toFixed(1));
        return {
          ...u,
          mannerTemp: Number(Math.min(99, u.mannerTemp + delta).toFixed(1)),
          mannerBadges: nextBadges,
        };
      })
    );

    showToast(
      `@${room.partnerHandle}님에게 매너 후기가 반영되어 매너온도가 상승했습니다!`
    );
  };

  return (
    <CosMeetContext.Provider
      value={{
        isLoggedIn,
        currentUser,
        loginWithProvider,
        logout,
        isLoginModalOpen,
        setLoginModalOpen,
        darkMode,
        toggleDarkMode,
        events,
        isSyncingEvents,
        eventsSyncedAt,
        syncOfficialEvents,
        users,
        teamPosts,
        proProfiles,
        clientRequests,
        communityPosts,
        chatRooms,
        getUserByHandle,
        cycleSlotStatus,
        createTeamPost,
        createProProfile,
        updateProProfile,
        upsertPromoProfile,
        createClientRequest,
        createCommunityPost,
        toggleCommunityLike,
        toggleCommunityRepost,
        toggleCommunityBookmark,
        addCommunityComment,
        addUserPortfolioPhoto,
        removeUserPortfolioPhoto,
        bumpUserPromo,
        updateUserVisibility,
        updateUserAvatar,
        applicationTarget,
        openApplicationModal,
        closeApplicationModal,
        submitApplication,
        sendChatMessage,
        confirmChatMatch,
        submitMannerReview,
        toast,
        showToast,
      }}
    >
      {children}
    </CosMeetContext.Provider>
  );
}

export function useCosMeet() {
  const ctx = useContext(CosMeetContext);
  if (!ctx) {
    throw new Error("useCosMeet must be used within CosMeetProvider");
  }
  return ctx;
}
