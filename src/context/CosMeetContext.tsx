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
    description: string;
    slots: Omit<TeamSlot, "id">[];
  }) => string;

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
    visibility: VisibilityMode;
  }) => void;
  toggleCommunityLike: (postId: string) => void;
  addCommunityComment: (postId: string, body: string) => void;

  bumpUserPromo: (handle: string) => void;
  updateUserVisibility: (handle: string, visibility: VisibilityMode) => void;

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

  const [events] = useState<CosEvent[]>(INITIAL_EVENTS);
  const [users, setUsers] = useState<CosUser[]>(INITIAL_USERS);
  const [teamPosts, setTeamPosts] = useState<TeamPost[]>(INITIAL_TEAM_POSTS);
  const [proProfiles] = useState<ProProfile[]>(INITIAL_PRO_PROFILES);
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
      likeCount: 0,
      likedByMe: false,
      visibility: input.visibility,
      createdAt: "방금 전",
      comments: [],
    };
    setCommunityPosts((prev) => [newPost, ...prev]);
    showToast("커뮤니티 게시글이 등록되었습니다!");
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
        users,
        teamPosts,
        proProfiles,
        clientRequests,
        communityPosts,
        chatRooms,
        getUserByHandle,
        cycleSlotStatus,
        createTeamPost,
        createClientRequest,
        createCommunityPost,
        toggleCommunityLike,
        addCommunityComment,
        bumpUserPromo,
        updateUserVisibility,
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
