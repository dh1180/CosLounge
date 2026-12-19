"use client";

import { mascotImage } from "@/lib/mascots";
import { upcoming, koreaDate, splitTeamPosts, untilKoreaMidnight } from "@/lib/events-data";
import { useBrowserState } from "./useBrowserState";
import { persistBlock, persistSavedItem } from "@/lib/supabase/preferences";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  INITIAL_CHAT_ROOMS,
  INITIAL_CLIENT_REQUESTS,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_PRO_PROFILES,
  INITIAL_TEAM_POSTS,
  INITIAL_USERS,
} from "@/lib/mock-data";
import {
  ActivityRole,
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
  UserTendency,
  VisibilityMode,
} from "@/lib/types";
import { getBackendMode } from "@/lib/env";
import {
  normalizeSocialHandle,
  sanitizeExternalUrl,
  sanitizeRedirectPath,
  validateHandle,
} from "@/lib/security";
import { uploadMediaImage } from "@/lib/media-upload";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { fetchProductionSnapshot } from "@/lib/supabase/repository";

export interface ApplicationModalTarget {
  contextType: "team" | "pro" | "request" | "promo";
  contextTitle: string;
  contextLink: string;
  partnerHandle: string;
  presetRoleOrOption?: string;
  schedule?: string;
  openChatUrl?: string;
}

interface CosMeetContextValue {
  backendMode: "supabase" | "demo";
  isHydrating: boolean;
  authUserId: string | null;
  isLoggedIn: boolean;
  currentUser: CosUser | null;
  loginWithProvider: (
    provider: "x" | "kakao" | "google",
    nextOverride?: string
  ) => void;
  linkXIdentity: (returnPath?: string) => Promise<void>;
  logout: () => void;
  isLoginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;

  saved: string[];
  toggleSaved: (key: string) => void;
  blockedHandles: string[];
  isBlocked: (handle?: string) => boolean;
  blockUser: (handle: string) => Promise<boolean>;
  unblockUser: (handle: string) => void;
  resetDemoSession: () => void;

  storageFailed: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;

  events: CosEvent[];
  isSyncingEvents: boolean;
  eventsSyncedAt: string | null;
  syncOfficialEvents: (silent?: boolean) => Promise<void>;
  users: CosUser[];
  teamPosts: TeamPost[];
  endedTeamPosts: TeamPost[];
  proProfiles: ProProfile[];
  clientRequests: ClientRequest[];
  communityPosts: CommunityPost[];
  chatRooms: ChatRoom[];

  getUserByHandle: (handle: string) => CosUser | undefined;
  cycleSlotStatus: (teamPostId: string, slotId: string) => void;
  updateTeamSlot: (
    teamPostId: string,
    slotId: string,
    patch: { status?: SlotStatus; matchedHandle?: string | null; note?: string }
  ) => void;
  createTeamPost: (input: {
    coverImage?: string;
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
  updateTeamPost: (
    postId: string,
    patch: {
      coverImage?: string | null;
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
      slots: TeamSlot[];
    }
  ) => Promise<boolean>;
  deleteTeamPost: (postId: string) => Promise<boolean>;

  createProProfile: (input: {
    category: ProCategory;
    nickname: string;
    handle: string;
    xHandle?: string;
    openChatUrl?: string;
    coverImage?: string;
    title: string;
    summary: string;
    region: string;
    leadTime: string;
    basePriceLabel: string;
    priceItems: { name: string; price: string; detail?: string }[];
    styleTags: string[];
    availableEventIds: string[];
    availableDatesLabel: string;
  }) => boolean;

  updateProProfile: (
    proId: string,
    patch: {
      title: string;
      summary: string;
      region: string;
      leadTime: string;
      basePriceLabel: string;
      coverImage?: string;
      visibility?: VisibilityMode;
      priceItems: { name: string; price: string; detail?: string }[];
      styleTags: string[];
      availableEventIds: string[];
      availableDatesLabel: string;
    }
  ) => void;
  deleteProProfile: (proId: string) => Promise<boolean>;

  upsertPromoProfile: (input: {
    handle: string;
    nickname: string;
    xHandle?: string;
    roles: ActivityRole[];
    mainGenres: string[];
    region: string;
    ageGroup: "adult" | "minor";
    playStyle: "즐코 위주" | "퀄코·싱크 중심" | "즐코·퀄코 밸런스";
    socialTags: string[];
    headline: string;
    bio: string;
    visibility: VisibilityMode;
  }) => void;

  updateMyProfile: (input: {
    handle?: string;
    nickname: string;
    bio: string;
    region: string;
    roles: ActivityRole[];
    mainGenres: string[];
    ageGroup: "adult" | "minor";
    xHandle?: string;
    instaHandle?: string;
    openChatUrl?: string;
    visibility: VisibilityMode;
    tendency: UserTendency;
  }) => Promise<{ ok: boolean; handle?: string; error?: string }>;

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
  updateClientRequest: (
    reqId: string,
    patch: Partial<
      Pick<
        ClientRequest,
        | "title"
        | "genreCharacter"
        | "targetDate"
        | "region"
        | "budgetText"
        | "description"
        | "status"
        | "eventId"
      >
    >
  ) => void;
  deleteClientRequest: (reqId: string) => void;

  createCommunityPost: (input: {
    board: CommunityBoardType;
    title: string;
    content: string;
    tags: string[];
    imageUrls?: string[];
    visibility: VisibilityMode;
  }) => void;
  updateCommunityPost: (
    postId: string,
    patch: {
      board: CommunityBoardType;
      title: string;
      content: string;
      tags: string[];
      visibility: VisibilityMode;
    }
  ) => void;
  deleteCommunityPost: (postId: string) => void;
  toggleCommunityLike: (postId: string) => void;
  toggleCommunityRepost: (postId: string) => void;
  addCommunityComment: (postId: string, body: string) => void;
  deleteCommunityComment: (postId: string, commentId: string) => void;

  addUserPortfolioPhoto: (
    handle: string,
    photo: {
      title: string;
      genre: string;
      caption: string;
      imageUrl: string;
    }
  ) => void;
  updateUserPortfolioPhoto: (
    handle: string,
    photoId: string,
    patch: { title: string; genre: string; caption: string }
  ) => void;
  pinUserPortfolioPhoto: (handle: string, photoId: string) => void;
  removeUserPortfolioPhoto: (handle: string, photoIndex: number) => void;

  bumpUserPromo: (handle: string) => void;
  updateUserVisibility: (handle: string, visibility: VisibilityMode) => void;
  updateUserAvatar: (handle: string, avatarUrl: string) => void;
  updateUserCover: (handle: string, coverUrl: string | null) => void;

  applicationTarget: ApplicationModalTarget | null;
  openApplicationModal: (target: ApplicationModalTarget) => void;
  closeApplicationModal: () => void;
  submitApplication: (formSummary: string) => string;

  sendChatMessage: (roomId: string, body: string, imageUrl?: string) => void;
  confirmChatMatch: (roomId: string) => void;
  submitMannerReview: (roomId: string, keywords: string[]) => void;

  toast: string | null;
  showToast: (msg: string) => void;
}

const CosMeetContext = createContext<CosMeetContextValue | null>(null);

const EMPTY_STRINGS: string[] = [];
const EMPTY_USERS: CosUser[] = [];
const EMPTY_TEAM_POSTS: TeamPost[] = [];
const EMPTY_PRO_PROFILES: ProProfile[] = [];
const EMPTY_CLIENT_REQUESTS: ClientRequest[] = [];
const EMPTY_COMMUNITY_POSTS: CommunityPost[] = [];
const EMPTY_CHAT_ROOMS: ChatRoom[] = [];
const initialSaved = INITIAL_COMMUNITY_POSTS.filter((p) => p.bookmarkedByMe).map(
  (p) => "post:" + p.id
);
const isBoolean = (value: unknown) => typeof value === "boolean";
const isStringList = (value: unknown) =>
  Array.isArray(value) && value.every((key) => typeof key === "string");
const isList = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item?.id === "string");

export function CosMeetProvider({ children }: { children: React.ReactNode }) {
  const backendMode = getBackendMode();
  const isLiveBackend = backendMode === "supabase";

  const [demoLoggedIn, setDemoLoggedIn, loginFailed] = useBrowserState(
    "demo-login",
    true,
    isBoolean,
    "sessionStorage",
    !isLiveBackend
  );
  const preferences = useRef({ uid: null as string | null, revision: 0, blockRevision: 0, pending: new Set<string>() });
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(isLiveBackend);
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [darkMode, setDarkMode, themeFailed] = useBrowserState(
    "dark",
    false,
    isBoolean,
    "localStorage",
    true
  );
  const [saved, setSaved, saveFailed] = useBrowserState<string[]>(
    "saved",
    isLiveBackend ? EMPTY_STRINGS : initialSaved,
    isStringList,
    "localStorage",
    !isLiveBackend
  );
  const [blockedHandles, setBlockedHandles, blockFailed] = useBrowserState<
    string[]
  >(
    "blocked",
    EMPTY_STRINGS,
    isStringList,
    "localStorage",
    !isLiveBackend
  );

  const [events, setEvents] = useState<CosEvent[]>(() => upcoming());
  const [isSyncingEvents, setIsSyncingEvents] = useState(false);
  const [eventsSyncedAt, setEventsSyncedAt] = useState<string | null>(null);
  const [users, setUsers, usersFailed] = useBrowserState<CosUser[]>(
    "users",
    isLiveBackend ? EMPTY_USERS : INITIAL_USERS,
    isList,
    "sessionStorage",
    !isLiveBackend
  );
  const [teamPosts, setTeamPosts, teamPostsFailed] = useBrowserState<TeamPost[]>(
    "teamPosts",
    isLiveBackend ? EMPTY_TEAM_POSTS : INITIAL_TEAM_POSTS,
    isList,
    "sessionStorage",
    !isLiveBackend
  );
  const [proProfiles, setProProfiles, proProfilesFailed] = useBrowserState<
    ProProfile[]
  >(
    "proProfiles",
    isLiveBackend ? EMPTY_PRO_PROFILES : INITIAL_PRO_PROFILES,
    isList,
    "sessionStorage",
    !isLiveBackend
  );
  const [clientRequests, setClientRequests, clientRequestsFailed] =
    useBrowserState<ClientRequest[]>(
      "clientRequests",
      isLiveBackend ? EMPTY_CLIENT_REQUESTS : INITIAL_CLIENT_REQUESTS,
      isList,
      "sessionStorage",
      !isLiveBackend
    );
  const [communityPosts, setCommunityPosts, communityPostsFailed] =
    useBrowserState<CommunityPost[]>(
      "communityPosts",
      isLiveBackend ? EMPTY_COMMUNITY_POSTS : INITIAL_COMMUNITY_POSTS,
      isList,
      "sessionStorage",
      !isLiveBackend
    );
  const [chatRooms, setChatRooms, chatRoomsFailed] = useBrowserState<ChatRoom[]>(
    "chatRooms",
    isLiveBackend ? EMPTY_CHAT_ROOMS : INITIAL_CHAT_ROOMS,
    isList,
    "sessionStorage",
    !isLiveBackend
  );

  const [applicationTarget, setApplicationTarget] =
    useState<ApplicationModalTarget | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const usersRef = useRef(users);

  useEffect(() => {
    usersRef.current = users;
  }, [users]);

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

  // Supabase query builders are lazy. Optimistic updates must still await the write.
  const syncChange = async (label: string, query: PromiseLike<{ error: unknown }>) => {
    const session = preferences.current;
    try {
      const { error } = await query;
      if (error) throw error;
    } catch {
      if (session === preferences.current) {
        showToast(`${label} 변경 사항이 서버에 저장되지 않았어요. 새로고침 후 다시 시도해 주세요.`);
      }
    }
  };

  // Production Supabase auth & live snapshot hydration
  useEffect(() => {
    if (!isLiveBackend) return;
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    let cancelled = false;

    let request = 0;
    const hydrate = async (uid: string | null) => {
      const current = ++request;
      if (uid !== preferences.current.uid) {
        preferences.current = { uid, revision: 0, blockRevision: 0, pending: new Set() };
        setSaved(EMPTY_STRINGS);
        setBlockedHandles(EMPTY_STRINGS);
        setIsHydrating(true);
      }
      setAuthUserId(uid);
      const { revision, blockRevision } = preferences.current;
      try {
        const snapshot = await fetchProductionSnapshot(supabase, uid);
        if (cancelled || current !== request || !snapshot) return;
        setUsers(snapshot.users);
        setTeamPosts(snapshot.teamPosts);
        setProProfiles(snapshot.proProfiles);
        setClientRequests(snapshot.clientRequests);
        setCommunityPosts(snapshot.communityPosts);
        setChatRooms(snapshot.chatRooms);
        if (uid) {
          // A refresh started before a completed save must not undo that save.
          if (snapshot.saved && revision === preferences.current.revision) setSaved(snapshot.saved);
          if (snapshot.blockedHandles && blockRevision === preferences.current.blockRevision) {
            setBlockedHandles(snapshot.blockedHandles);
          }
        } else {
          setSaved(EMPTY_STRINGS);
          setBlockedHandles(EMPTY_STRINGS);
        }
      } finally {
        if (!cancelled && current === request) setIsHydrating(false);
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled && request === 0) void hydrate(data.user?.id ?? null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      void hydrate(session?.user?.id ?? null);
    });

    return () => {
      cancelled = true;
      authSub.subscription.unsubscribe();
    };
  }, [
    isLiveBackend,
    setBlockedHandles,
    setChatRooms,
    setClientRequests,
    setCommunityPosts,
    setProProfiles,
    setSaved,
    setTeamPosts,
    setUsers,
  ]);

  // Production Supabase Realtime 1:1 chat message subscription
  useEffect(() => {
    if (!isLiveBackend || !authUserId) return;
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`coslounge-chat-${authUserId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          const row = payload.new as {
            id: string;
            room_id: string;
            sender_id: string;
            body: string;
            image_url?: string | null;
            is_application_form?: boolean;
            created_at?: string;
          };
          const sender = usersRef.current.find((u) => u.id === row.sender_id);
          const senderHandle = sender?.handle ?? "partner";
          const createdAt = row.created_at
            ? new Date(row.created_at).toLocaleTimeString("ko-KR", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "방금 전";

          setChatRooms((prev) =>
            prev.map((room) => {
              if (room.id !== row.room_id) return room;
              if (room.messages.some((m) => m.id === row.id)) return room;
              return {
                ...room,
                messages: [
                  ...room.messages,
                  {
                    id: row.id,
                    senderHandle,
                    body: row.body,
                    imageUrl: row.image_url ?? undefined,
                    isApplicationForm: Boolean(row.is_application_form),
                    createdAt,
                  },
                ],
              };
            })
          );
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isLiveBackend, authUserId, setChatRooms]);

  const syncOfficialEvents = async (silent = false) => {
    setIsSyncingEvents(true);
    try {
      const res = await fetch("/api/events");
      if (!res.ok) throw new Error("Event sync failed");
      const data = await res.json();
      if (!Array.isArray(data.events)) {
        throw new Error("No events");
      }
      setEvents(data.events);
      setEventsSyncedAt(data.syncedAt ?? null);
      if (!silent) {
        const verified = data.syncedAt && !data.includesSnapshot;
        showToast(
          verified
            ? `행사 일정 ${data.events.length}건을 불러왔어요.`
            : "실시간 확인이 어려운 행사는 마지막으로 확인된 일정을 표시해요."
        );
      }
    } catch {
      if (!silent) {
        showToast("일정을 업데이트하지 못했어요. 이전 일정을 유지합니다.");
      }
    } finally {
      setIsSyncingEvents(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let today = koreaDate();
    const refresh = () => fetch("/api/events")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          !cancelled &&
          data &&
          Array.isArray(data.events)
        ) {
          setEvents(data.events);
          setEventsSyncedAt(data.syncedAt ?? null);
        }
      })
      .catch(() => {
        // Keep the last verified schedule on network failure.
      });
    void refresh();
    let timer: number;
    const checkDay = () => {
      window.clearTimeout(timer);
      const now = new Date();
      const nextDay = koreaDate(now);
      if (today !== nextDay) {
        today = nextDay;
        // Invalidate the lists immediately, even if the schedule fetch fails.
        setEvents(current => current.filter(event => event.endDate >= nextDay));
        setApplicationTarget(target =>
          target?.contextType === "team" && target.schedule && target.schedule < nextDay ? null : target
        );
        void refresh();
      }
      timer = window.setTimeout(checkDay, untilKoreaMidnight(now));
    };
    checkDay();
    document.addEventListener("visibilitychange", checkDay);
    window.addEventListener("pageshow", checkDay);
    window.addEventListener("focus", checkDay);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkDay);
      window.removeEventListener("pageshow", checkDay);
      window.removeEventListener("focus", checkDay);
      cancelled = true;
    };
  }, []);

  const isLoggedIn = isLiveBackend ? Boolean(authUserId) : demoLoggedIn;
  const { active, ended } = splitTeamPosts(teamPosts, koreaDate());

  const currentUser = isLoggedIn
    ? isLiveBackend
      ? users.find((u) => u.id === authUserId) ?? null
      : users.find((u) => u.handle === "yuna_cos") ?? users[0] ?? null
    : null;

  const loginWithProvider = (
    provider: "x" | "kakao" | "google",
    nextOverride?: string
  ) => {
    if (isLiveBackend) {
      const supabase = getBrowserSupabaseClient();
      if (!supabase) return;
      let rawNext = nextOverride;
      if (!rawNext && typeof window !== "undefined") {
        if (window.location.pathname === "/login") {
          rawNext =
            new URLSearchParams(window.location.search).get("next") ?? "/";
        } else {
          rawNext = `${window.location.pathname}${window.location.search}`;
        }
      }
      const sanitized = sanitizeRedirectPath(rawNext);
      const next =
        sanitized === "/login" || sanitized.startsWith("/login?")
          ? "/"
          : sanitized;
      void supabase.auth
        .signInWithOAuth({
          provider,
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
              next
            )}`,
          },
        })
        .then(({ error }) => {
          if (error) {
            const msg = error.message.toLowerCase();
            if (msg.includes("not enabled") || msg.includes("unsupported provider")) {
              showToast(
                "해당 소셜 로그인은 현재 준비 중입니다. X(트위터) 또는 이메일 로그인을 이용해 주세요."
              );
            } else {
              showToast(
                "소셜 로그인 연결에 실패했습니다. 잠시 후 다시 시도해 주세요."
              );
            }
          }
        });
      return;
    }

    setDemoLoggedIn(true);
    setLoginModalOpen(false);
    const label =
      provider === "x"
        ? "X(트위터) 연동"
        : provider === "kakao"
        ? "카카오"
        : "Google";
    showToast(`${label} 체험 모드로 로그인했습니다 (@yuna_cos)`);
  };

  const linkXIdentity = async (returnPath = "/settings") => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    if (!isLiveBackend) {
      if (currentUser) {
        setUsers((prev) =>
          prev.map((u) =>
            u.handle === currentUser.handle
              ? { ...u, xVerified: true, xHandle: u.xHandle || `@${u.handle}` }
              : u
          )
        );
      }
      showToast("체험 모드에서 X 인증 뱃지가 활성화되었습니다.");
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const safeNext = sanitizeRedirectPath(returnPath);
    const { error } = await supabase.auth.linkIdentity({
      provider: "x",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          safeNext
        )}&linked=x`,
      },
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes("manual linking")) {
        showToast(
          "Supabase Auth에서 'Enable Manual Linking' 설정을 켜면 타 계정에서도 X 추가 인증이 가능합니다."
        );
      } else if (lower.includes("already")) {
        showToast("이미 다른 계정에 연동된 X 계정이거나 이미 인증이 완료되었습니다.");
      } else {
        showToast(`X 계정 연동에 실패했습니다: ${error.message}`);
      }
    }
  };

  const logout = () => {
    if (isLiveBackend) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void supabase.auth.signOut().then(() => {
          setAuthUserId(null);
          setApplicationTarget(null);
          showToast("로그아웃되었습니다.");
        });
      }
      return;
    }

    setDemoLoggedIn(false);
    setApplicationTarget(null);
    showToast(
      "비회원 열람 모드로 전환되었습니다 (회원 공개 글이 잠금 표시됩니다)"
    );
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const isBlocked = (handle?: string) => {
    if (!handle) return false;
    return blockedHandles.includes(handle.replace(/^@/, "").toLowerCase());
  };

  const changeBlock = async (handle: string, blocked: boolean) => {
    const normalized = handle.replace(/^@/, "").toLowerCase();
    if (!normalized || normalized === currentUser?.handle.toLowerCase()) return false;
    if (isLiveBackend) {
      const session = preferences.current;
      const key = "block:" + normalized;
      const client = getBrowserSupabaseClient();
      const target = users.find((u) => u.handle.toLowerCase() === normalized);
      if (!client || !target || !authUserId || session.uid !== authUserId || isHydrating) return false;
      if (session.pending.has(key)) return false;
      session.pending.add(key);
      try {
        await persistBlock(client, authUserId, target.id, blocked);
        if (session !== preferences.current) return false;
        session.blockRevision++;
      } catch {
        return false;
      } finally {
        session.pending.delete(key);
      }
    }

    setBlockedHandles((prev) => {
      const others = prev.filter((item) => item !== normalized);
      return blocked ? [normalized, ...others] : others;
    });
    return true;
  };

  const blockUser = (handle: string) => changeBlock(handle, true);
  const unblockUser = async (handle: string) => {
    const ok = await changeBlock(handle, false);
    showToast(ok ? `@${handle}님 차단을 해제했습니다.` : "차단을 해제하지 못했어요. 다시 시도해 주세요.");
  };

  const resetDemoSession = () => {
    if (typeof window !== "undefined") {
      Object.keys(window.sessionStorage).forEach((k) => {
        if (k.startsWith("coslounge:v1:")) window.sessionStorage.removeItem(k);
      });
    }
    setUsers(INITIAL_USERS);
    setTeamPosts(INITIAL_TEAM_POSTS);
    setProProfiles(INITIAL_PRO_PROFILES);
    setClientRequests(INITIAL_CLIENT_REQUESTS);
    setCommunityPosts(INITIAL_COMMUNITY_POSTS);
    setChatRooms(INITIAL_CHAT_ROOMS);
    setSaved(initialSaved);
    setBlockedHandles([]);
    showToast("로컬 세션 데이터가 초기화되었습니다.");
  };

  const getUserByHandle = (handle: string) => {
    const normalized = handle.replace(/^@/, "").toLowerCase();
    return users.find((u) => u.handle.toLowerCase() === normalized);
  };

  const cycleSlotStatus = (teamPostId: string, slotId: string) => {
    const targetPost = teamPosts.find(
      (post) =>
        post.id === teamPostId &&
        Boolean(currentUser) &&
        post.authorHandle === currentUser?.handle
    );
    const targetSlot = targetPost?.slots.find((slot) => slot.id === slotId);
    if (!targetPost || !targetSlot) return;

    const order: SlotStatus[] = ["open", "pending", "filled"];
    const nextStatus: SlotStatus =
      order[(order.indexOf(targetSlot.status) + 1) % order.length];

    setTeamPosts((prev) =>
      prev.map((post) => {
        if (post.id !== teamPostId) return post;
        return {
          ...post,
          slots: post.slots.map((slot) => {
            if (slot.id !== slotId) return slot;
            return {
              ...slot,
              status: nextStatus,
              matchedHandle:
                nextStatus === "filled" ? slot.matchedHandle : undefined,
            };
          }),
        };
      })
    );

    if (isLiveBackend) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("모집 상태", supabase
          .from("team_slots")
          .update({
            status: nextStatus,
            ...(nextStatus !== "filled" ? { matched_handle: null } : {}),
          })
          .eq("id", slotId));
      }
    }

    showToast("슬롯 모집 상태가 업데이트되었습니다.");
  };

  const updateTeamSlot: CosMeetContextValue["updateTeamSlot"] = (
    teamPostId,
    slotId,
    patch
  ) => {
    const targetPost = teamPosts.find(
      (post) =>
        post.id === teamPostId &&
        Boolean(currentUser) &&
        post.authorHandle === currentUser?.handle
    );
    if (!targetPost) return;

    const cleanMatched =
      patch.matchedHandle === null
        ? undefined
        : patch.matchedHandle !== undefined
        ? patch.matchedHandle.replace(/^@+/, "").trim() || undefined
        : undefined;

    setTeamPosts((prev) =>
      prev.map((post) => {
        if (post.id !== teamPostId) return post;
        return {
          ...post,
          slots: post.slots.map((slot) => {
            if (slot.id !== slotId) return slot;
            const nextStatus = patch.status ?? slot.status;
            return {
              ...slot,
              status: nextStatus,
              matchedHandle:
                nextStatus !== "filled"
                  ? undefined
                  : patch.matchedHandle !== undefined
                  ? cleanMatched
                  : slot.matchedHandle,
              note: patch.note !== undefined ? patch.note : slot.note,
            };
          }),
        };
      })
    );

    if (isLiveBackend) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.status && patch.status !== "filled") {
          dbPatch.matched_handle = null;
          dbPatch.matched_user_id = null;
        } else if (patch.matchedHandle !== undefined) {
          dbPatch.matched_handle = cleanMatched ?? null;
          const matchedUser = cleanMatched
            ? getUserByHandle(cleanMatched)
            : undefined;
          dbPatch.matched_user_id = matchedUser?.id ?? null;
        }
        if (patch.note !== undefined) dbPatch.note = patch.note;

        void supabase
          .from("team_slots")
          .update(dbPatch)
          .eq("id", slotId)
          .then(({ error }) => {
            if (error) {
              showToast("슬롯 변경 사항을 저장하지 못했습니다.");
            }
          });
      }
    }

    showToast("모집 슬롯 정보가 업데이트되었습니다.");
  };

  const createTeamPost: CosMeetContextValue["createTeamPost"] = (input) => {
    const newId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `tp-${Date.now()}`;
    const safeOpenChat = sanitizeExternalUrl(input.openChatUrl);
    const gradients = [
      "from-rose-600 via-pink-500 to-rose-400",
      "from-zinc-900 via-zinc-700 to-rose-600",
      "from-slate-800 via-zinc-700 to-rose-500",
    ];
    const bannerGradient = gradients[teamPosts.length % gradients.length];
    const slotsWithIds: TeamSlot[] = input.slots.map((s, idx) => ({
      ...s,
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `sl-new-${Date.now()}-${idx}`,
    }));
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
      openChatUrl: safeOpenChat,
      visibility: input.visibility,
      coverImage: input.coverImage,
      bannerGradient,
      createdAt: "방금 전",
      slots: slotsWithIds,
    };
    setTeamPosts((prev) => [newPost, ...prev]);

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedCover = input.coverImage
            ? await uploadMediaImage(input.coverImage, "team")
            : null;
          const { error: postErr } = await supabase.from("team_posts").insert({
            id: newId,
            author_id: authUserId,
            event_slug: input.eventId || null,
            title: input.title,
            genre: input.genre,
            purpose: input.purpose,
            target_date: input.targetDate,
            region: input.region,
            age_limit: input.ageLimit,
            description: input.description,
            cover_image: uploadedCover,
            open_chat_url: safeOpenChat ?? null,
            visibility: input.visibility,
            banner_gradient: bannerGradient,
          });
          if (postErr) {
            showToast("팀코 모집글 DB 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.");
            return;
          }
          if (slotsWithIds.length > 0) {
            await supabase.from("team_slots").insert(
              slotsWithIds.map((slot, idx) => ({
                id: slot.id,
                team_post_id: newId,
                character_name: slot.characterName,
                role_type: slot.roleType,
                status: slot.status,
                matched_handle: slot.matchedHandle ?? null,
                note: slot.note || "",
                sort_order: idx,
              }))
            );
          }
        })();
      }
    }

    showToast("새 팀코 모집글과 캐릭터 슬롯이 등록되었습니다!");
    return newId;
  };

  const updateTeamPost: CosMeetContextValue["updateTeamPost"] = async (
    postId,
    patch
  ) => {
    const existing = teamPosts.find(
      (p) =>
        p.id === postId &&
        Boolean(currentUser) &&
        p.authorHandle === currentUser?.handle
    );
    if (!existing) return false;

    const safeOpenChat = sanitizeExternalUrl(patch.openChatUrl);
    const normalizedSlots: TeamSlot[] = patch.slots.map((slot, idx) => ({
      ...slot,
      id:
        slot.id && /^[0-9a-f-]{36}$/i.test(slot.id)
          ? slot.id
          : typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `sl-edit-${Date.now()}-${idx}`,
      matchedHandle:
        slot.status === "filled" && slot.matchedHandle
          ? slot.matchedHandle.replace(/^@+/, "").trim() || undefined
          : undefined,
    }));

    const nextCover =
      patch.coverImage === null
        ? undefined
        : patch.coverImage !== undefined
        ? patch.coverImage
        : existing.coverImage;

    setTeamPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              title: patch.title,
              genre: patch.genre,
              eventId: patch.eventId || undefined,
              purpose: patch.purpose,
              targetDate: patch.targetDate,
              region: patch.region,
              ageLimit: patch.ageLimit,
              visibility: patch.visibility,
              openChatUrl: safeOpenChat,
              coverImage: nextCover,
              description: patch.description,
              slots: normalizedSlots,
            }
          : post
      )
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        const uploadedCover =
          patch.coverImage === null
            ? null
            : patch.coverImage
            ? await uploadMediaImage(patch.coverImage, "team")
            : existing.coverImage ?? null;

        const { error: postErr } = await supabase
          .from("team_posts")
          .update({
            title: patch.title,
            genre: patch.genre,
            event_slug: patch.eventId || null,
            purpose: patch.purpose,
            target_date: patch.targetDate,
            region: patch.region,
            age_limit: patch.ageLimit,
            visibility: patch.visibility,
            open_chat_url: safeOpenChat ?? null,
            cover_image: uploadedCover,
            description: patch.description,
          })
          .eq("id", postId)
          .eq("author_id", authUserId);

        if (postErr) {
          showToast("모집글 수정 저장에 실패했습니다.");
          return false;
        }

        await supabase.from("team_slots").delete().eq("team_post_id", postId);
        if (normalizedSlots.length > 0) {
          await supabase.from("team_slots").insert(
            normalizedSlots.map((slot, idx) => {
              const matchedUser = slot.matchedHandle
                ? getUserByHandle(slot.matchedHandle)
                : undefined;
              return {
                id: slot.id,
                team_post_id: postId,
                character_name: slot.characterName,
                role_type: slot.roleType,
                status: slot.status,
                matched_handle: slot.matchedHandle ?? null,
                matched_user_id: matchedUser?.id ?? null,
                note: slot.note || "",
                sort_order: idx,
              };
            })
          );
        }
      }
    }

    showToast("팀코 모집글이 수정되었습니다.");
    return true;
  };

  const deleteTeamPost: CosMeetContextValue["deleteTeamPost"] = async (
    postId
  ) => {
    const existing = teamPosts.find(
      (p) =>
        p.id === postId &&
        Boolean(currentUser) &&
        p.authorHandle === currentUser?.handle
    );
    if (!existing) return false;

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("team_posts")
          .delete()
          .eq("id", postId)
          .eq("author_id", authUserId);
        if (error) {
          showToast("모집글 삭제에 실패했습니다.");
          return false;
        }
      }
    }

    setTeamPosts((prev) => prev.filter((p) => p.id !== postId));
    showToast("팀코 모집글이 삭제되었습니다.");
    return true;
  };

  const createProProfile: CosMeetContextValue["createProProfile"] = (input) => {
    if (!currentUser) return false;
    const safeOpenChat = sanitizeExternalUrl(input.openChatUrl);
    const normalizedX = normalizeSocialHandle(input.xHandle, "x");
    const normalizedHandle = isLiveBackend
      ? currentUser.handle
      : input.handle
          .replace(/^@/, "")
          .replace(/[^a-zA-Z0-9_]/g, "")
          .toLowerCase() || currentUser.handle;

    const existingOwner = getUserByHandle(normalizedHandle);
    if (
      !isLiveBackend &&
      existingOwner &&
      existingOwner.handle !== currentUser.handle &&
      !proProfiles.some(
        (p) =>
          p.userHandle === normalizedHandle &&
          p.createdBy === currentUser.handle
      )
    ) {
      showToast(
        "이미 사용 중인 아이디예요. 다른 고유 링크 아이디를 선택해 주세요."
      );
      return false;
    }

    setUsers((prev) => {
      const exists = prev.find((u) => u.handle === normalizedHandle);
      if (exists) {
        const mergedRoles = exists.roles.includes(input.category)
          ? exists.roles
          : [...exists.roles.filter((r) => r !== "spectator"), input.category];
        return prev.map((u) =>
          u.handle === normalizedHandle
            ? {
                ...u,
                nickname: input.nickname || u.nickname,
                roles: mergedRoles,
                xHandle: normalizedX || u.xHandle,
                openChatUrl: safeOpenChat || u.openChatUrl,
              }
            : u
        );
      }
      const newUser: CosUser = {
        id: `u-pro-${Date.now()}`,
        handle: normalizedHandle,
        nickname: input.nickname,
        avatarGradient: "from-rose-600 to-pink-500",
        avatarEmoji: "✦",
        bio: input.summary,
        roles: [input.category],
        mainGenres: ["서브컬처 종합"],
        region: input.region,
        ageGroup: "adult",
        xHandle: normalizedX,
        xVerified: false,
        openChatUrl: safeOpenChat,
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

    const newProId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `pro-${Date.now()}`;

    const coverPreview = input.coverImage || mascotImage(input.category);

    const newProfile: ProProfile = {
      id: newProId,
      createdBy: currentUser.handle,
      userHandle: normalizedHandle,
      category: input.category,
      title: input.title,
      summary: input.summary,
      region: input.region,
      leadTime: input.leadTime,
      basePriceLabel: input.basePriceLabel,
      coverImage: coverPreview,
      priceItems: input.priceItems,
      portfolioSamples: [
        {
          title: `${input.nickname} 대표 포트폴리오`,
          tag: "NEW",
          gradient: "from-rose-600 to-pink-500",
        },
        {
          title: input.priceItems[0]?.name || "맞춤 작업 샘플",
          tag: input.styleTags[0] || "추천",
          gradient: "from-zinc-800 to-zinc-900",
        },
      ],
      styleTags: input.styleTags,
      availableEventIds: input.availableEventIds,
      availableDatesLabel: input.availableDatesLabel,
      isBoosted: false,
      visibility: "public",
    };

    setProProfiles((prev) => [newProfile, ...prev]);

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedCover = input.coverImage
            ? await uploadMediaImage(input.coverImage, "portfolio")
            : mascotImage(input.category);

          const mergedRoles = currentUser.roles.includes(input.category)
            ? currentUser.roles
            : [...currentUser.roles.filter((r) => r !== "spectator"), input.category];

          await supabase
            .from("users")
            .update({
              roles: mergedRoles,
              ...(safeOpenChat ? { open_chat_url: safeOpenChat } : {}),
              ...(!currentUser.xVerified && normalizedX
                ? { x_handle: normalizedX }
                : {}),
            })
            .eq("id", authUserId);

          const { error } = await supabase.from("pro_profiles").insert({
            id: newProId,
            user_id: authUserId,
            category: input.category,
            title: input.title,
            summary: input.summary,
            region: input.region,
            lead_time: input.leadTime,
            base_price_label: input.basePriceLabel,
            cover_image: uploadedCover,
            price_items: input.priceItems,
            portfolio_samples: newProfile.portfolioSamples,
            style_tags: input.styleTags,
            available_event_slugs: input.availableEventIds,
            available_dates_label: input.availableDatesLabel,
            visibility: "public",
          });
          if (error) {
            showToast("작업자 프로필 DB 저장에 실패했습니다.");
            return;
          }
          if (uploadedCover !== coverPreview) {
            setProProfiles((prev) =>
              prev.map((p) =>
                p.id === newProId ? { ...p, coverImage: uploadedCover } : p
              )
            );
          }
        })();
      }
    }

    showToast("작업자 프로필이 등록되었습니다!");
    return true;
  };

  const updateProProfile: CosMeetContextValue["updateProProfile"] = (
    proId,
    patch
  ) => {
    if (
      !currentUser ||
      !proProfiles.some(
        (p) =>
          p.id === proId &&
          (p.createdBy ?? p.userHandle) === currentUser.handle
      )
    ) {
      return;
    }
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
              coverImage: patch.coverImage ?? pro.coverImage,
              visibility: patch.visibility ?? pro.visibility,
              priceItems: patch.priceItems,
              styleTags: patch.styleTags,
              availableEventIds: patch.availableEventIds,
              availableDatesLabel: patch.availableDatesLabel,
            }
          : pro
      )
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedCover = patch.coverImage
            ? await uploadMediaImage(patch.coverImage, "portfolio")
            : undefined;
          const { error } = await supabase
            .from("pro_profiles")
            .update({
              title: patch.title,
              summary: patch.summary,
              region: patch.region,
              lead_time: patch.leadTime,
              base_price_label: patch.basePriceLabel,
              ...(uploadedCover ? { cover_image: uploadedCover } : {}),
              ...(patch.visibility ? { visibility: patch.visibility } : {}),
              price_items: patch.priceItems,
              style_tags: patch.styleTags,
              available_event_slugs: patch.availableEventIds,
              available_dates_label: patch.availableDatesLabel,
            })
            .eq("id", proId)
            .eq("user_id", authUserId);
          if (error) {
            showToast("작업자 프로필 수정 저장에 실패했습니다.");
            return;
          }
          if (uploadedCover && uploadedCover !== patch.coverImage) {
            setProProfiles((prev) =>
              prev.map((pro) =>
                pro.id === proId ? { ...pro, coverImage: uploadedCover } : pro
              )
            );
          }
        })();
      }
    }

    showToast("작업자 프로필과 예약 가능 일정이 수정되었습니다.");
  };

  const deleteProProfile: CosMeetContextValue["deleteProProfile"] = async (
    proId
  ) => {
    if (
      !currentUser ||
      !proProfiles.some(
        (p) =>
          p.id === proId &&
          (p.createdBy ?? p.userHandle) === currentUser.handle
      )
    ) {
      return false;
    }

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("pro_profiles")
          .delete()
          .eq("id", proId)
          .eq("user_id", authUserId);
        if (error) {
          showToast("작업자 프로필 삭제에 실패했습니다.");
          return false;
        }
      }
    }

    setProProfiles((prev) => prev.filter((p) => p.id !== proId));
    showToast("작업자 프로필이 삭제되었습니다.");
    return true;
  };

  const upsertPromoProfile: CosMeetContextValue["upsertPromoProfile"] = (
    input
  ) => {
    const cleanHandle =
      input.handle
        .replace(/^@/, "")
        .replace(/[^a-zA-Z0-9_]/g, "")
        .toLowerCase() ||
      currentUser?.handle ||
      "yuna_cos";

    setUsers((prev) => {
      const existing = prev.find(
        (u) =>
          (authUserId && u.id === authUserId) ||
          u.handle.toLowerCase() === cleanHandle
      );
      if (existing) {
        const updated: CosUser = {
          ...existing,
          handle: cleanHandle,
          nickname: input.nickname || existing.nickname,
          xHandle: input.xHandle || existing.xHandle,
          roles: input.roles.length > 0 ? input.roles : existing.roles,
          mainGenres:
            input.mainGenres.length > 0
              ? input.mainGenres
              : existing.mainGenres,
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
        return [
          updated,
          ...prev.filter(
            (u) => u.id !== updated.id && u.handle.toLowerCase() !== cleanHandle
          ),
        ];
      }
      const created: CosUser = {
        id: authUserId ?? `u-promo-${Date.now()}`,
        handle: cleanHandle,
        nickname: input.nickname || cleanHandle,
        avatarGradient: "from-indigo-600 to-blue-500",
        avatarEmoji: "✦",
        bio: input.bio,
        roles: input.roles.length > 0 ? input.roles : ["cosplayer"],
        mainGenres:
          input.mainGenres.length > 0 ? input.mainGenres : ["서브컬처"],
        region: input.region,
        ageGroup: input.ageGroup,
        xHandle: normalizeSocialHandle(input.xHandle, "x"),
        xVerified: false,
        mannerTemp: 36.5,
        mannerBadges: [],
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
      return [
        created,
        ...prev.filter(
          (u) => u.id !== created.id && u.handle.toLowerCase() !== cleanHandle
        ),
      ];
    });

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          await supabase
            .from("users")
            .update({
              nickname: input.nickname,
              x_handle: input.xHandle || null,
              roles: input.roles,
              main_genres: input.mainGenres,
              region: input.region,
              age_group: input.ageGroup,
              visibility: input.visibility,
              bio: input.bio,
              bumped_at: new Date().toISOString(),
            })
            .eq("id", authUserId);

          await supabase.from("user_tendencies").upsert({
            user_id: authUserId,
            play_style: input.playStyle,
            social_tags: input.socialTags,
            headline: input.headline,
          });
        })();
      }
    }

    showToast("코스친소 프로필 카드가 업데이트되었습니다!");
  };

  const updateMyProfile: CosMeetContextValue["updateMyProfile"] = async (
    input
  ) => {
    if (!currentUser) {
      return { ok: false, error: "로그인이 필요합니다." };
    }

    const oldHandle = currentUser.handle;
    let nextHandle = oldHandle;

    if (input.handle && input.handle.trim().replace(/^@+/, "") !== oldHandle) {
      const checked = validateHandle(input.handle);
      if (!checked.ok) {
        return { ok: false, error: checked.reason || "유효하지 않은 아이디입니다." };
      }
      nextHandle = checked.handle;

      const conflict = users.find(
        (u) =>
          u.id !== currentUser.id &&
          u.handle.toLowerCase() === nextHandle.toLowerCase()
      );
      if (conflict) {
        return { ok: false, error: "이미 사용 중인 아이디입니다." };
      }
    }

    const cleanNickname = input.nickname.trim();
    if (!cleanNickname || cleanNickname.length > 30) {
      return { ok: false, error: "닉네임은 1~30자로 입력해 주세요." };
    }

    const normalizedX = currentUser.xVerified
      ? currentUser.xHandle
      : normalizeSocialHandle(input.xHandle, "x");
    const normalizedInsta = normalizeSocialHandle(input.instaHandle, "instagram");
    const safeOpenChat = sanitizeExternalUrl(input.openChatUrl);
    const nextRoles: ActivityRole[] = input.roles.length > 0 ? input.roles : ["cosplayer"];

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        const { error: userErr } = await supabase
          .from("users")
          .update({
            handle: nextHandle,
            nickname: cleanNickname,
            bio: input.bio.trim(),
            region: input.region.trim() || "서울/수도권",
            roles: nextRoles,
            main_genres: input.mainGenres,
            age_group: input.ageGroup,
            x_handle: normalizedX ?? null,
            insta_handle: normalizedInsta ?? null,
            open_chat_url: safeOpenChat ?? null,
            visibility: input.visibility,
          })
          .eq("id", authUserId);

        if (userErr) {
          const isUnique =
            userErr.code === "23505" ||
            userErr.message.toLowerCase().includes("unique");
          return {
            ok: false,
            error: isUnique
              ? "이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요."
              : "프로필 저장 중 오류가 발생했습니다.",
          };
        }

        const { error: tendErr } = await supabase
          .from("user_tendencies")
          .upsert({
            user_id: authUserId,
            play_style: input.tendency.playStyle,
            social_tags: input.tendency.socialTags,
            avoid_notes: input.tendency.avoidNotes.trim(),
            headline: input.tendency.headline.trim(),
          });

        if (tendErr) {
          showToast("성향표 일부 저장에 실패했습니다. 다시 시도해 주세요.");
        }
      }
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              handle: nextHandle,
              nickname: cleanNickname,
              bio: input.bio.trim(),
              region: input.region.trim() || "서울/수도권",
              roles: nextRoles,
              mainGenres: input.mainGenres,
              ageGroup: input.ageGroup,
              xHandle: normalizedX,
              instaHandle: normalizedInsta,
              openChatUrl: safeOpenChat,
              visibility: input.visibility,
              tendency: {
                playStyle: input.tendency.playStyle,
                socialTags: input.tendency.socialTags,
                avoidNotes: input.tendency.avoidNotes.trim(),
                headline: input.tendency.headline.trim(),
              },
            }
          : u
      )
    );

    if (nextHandle !== oldHandle) {
      setTeamPosts((prev) =>
        prev.map((tp) => ({
          ...tp,
          authorHandle:
            tp.authorHandle === oldHandle ? nextHandle : tp.authorHandle,
          slots: tp.slots.map((s) =>
            s.matchedHandle === oldHandle
              ? { ...s, matchedHandle: nextHandle }
              : s
          ),
        }))
      );
      setProProfiles((prev) =>
        prev.map((pro) => ({
          ...pro,
          userHandle:
            pro.userHandle === oldHandle ? nextHandle : pro.userHandle,
          createdBy: pro.createdBy === oldHandle ? nextHandle : pro.createdBy,
        }))
      );
      setClientRequests((prev) =>
        prev.map((req) =>
          req.authorHandle === oldHandle
            ? { ...req, authorHandle: nextHandle }
            : req
        )
      );
      setCommunityPosts((prev) =>
        prev.map((post) => ({
          ...post,
          authorHandle:
            post.authorHandle === oldHandle ? nextHandle : post.authorHandle,
          comments: post.comments.map((c) =>
            c.authorHandle === oldHandle
              ? { ...c, authorHandle: nextHandle }
              : c
          ),
        }))
      );
      setChatRooms((prev) =>
        prev.map((room) => ({
          ...room,
          messages: room.messages.map((m) =>
            m.senderHandle === oldHandle
              ? { ...m, senderHandle: nextHandle }
              : m
          ),
        }))
      );
    }

    showToast("프로필이 성공적으로 수정되었습니다.");
    return { ok: true, handle: nextHandle };
  };

  const createClientRequest: CosMeetContextValue["createClientRequest"] = (
    input
  ) => {
    const newId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `req-${Date.now()}`;
    const newReq: ClientRequest = {
      id: newId,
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

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("구인글", supabase.from("client_requests").insert({
          id: newId,
          author_id: authUserId,
          category: input.category,
          event_slug: input.eventId || null,
          title: input.title,
          genre_character: input.genreCharacter,
          target_date: input.targetDate,
          region: input.region,
          budget_text: input.budgetText,
          description: input.description,
        }));
      }
    }

    showToast("구인 게시글이 등록되었습니다!");
  };

  const updateClientRequest: CosMeetContextValue["updateClientRequest"] = (
    reqId,
    patch
  ) => {
    if (
      !currentUser ||
      !clientRequests.some(
        (r) => r.id === reqId && r.authorHandle === currentUser.handle
      )
    ) {
      return;
    }

    setClientRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, ...patch } : r))
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.genreCharacter !== undefined)
          dbPatch.genre_character = patch.genreCharacter;
        if (patch.targetDate !== undefined) dbPatch.target_date = patch.targetDate;
        if (patch.region !== undefined) dbPatch.region = patch.region;
        if (patch.budgetText !== undefined) dbPatch.budget_text = patch.budgetText;
        if (patch.description !== undefined)
          dbPatch.description = patch.description;
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.eventId !== undefined)
          dbPatch.event_slug = patch.eventId || null;

        void syncChange("구인글", supabase
          .from("client_requests")
          .update(dbPatch)
          .eq("id", reqId)
          .eq("author_id", authUserId));
      }
    }

    showToast(
      patch.status === "closed"
        ? "구인글이 마감 처리되었습니다."
        : patch.status === "open"
        ? "구인글이 다시 구인 중으로 변경되었습니다."
        : "구인글이 수정되었습니다."
    );
  };

  const deleteClientRequest: CosMeetContextValue["deleteClientRequest"] = (
    reqId
  ) => {
    if (
      !currentUser ||
      !clientRequests.some(
        (r) => r.id === reqId && r.authorHandle === currentUser.handle
      )
    ) {
      return;
    }

    setClientRequests((prev) => prev.filter((r) => r.id !== reqId));

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("구인글", supabase
          .from("client_requests")
          .delete()
          .eq("id", reqId)
          .eq("author_id", authUserId));
      }
    }

    showToast("구인글이 삭제되었습니다.");
  };

  const createCommunityPost: CosMeetContextValue["createCommunityPost"] = (
    input
  ) => {
    const newId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `cm-${Date.now()}`;
    const newPost: CommunityPost = {
      id: newId,
      authorHandle: currentUser?.handle ?? "yuna_cos",
      board: input.board,
      title: input.title,
      content: input.content,
      tags: input.tags,
      thumbnailGradient:
        input.board === "gallery"
          ? "from-rose-600 via-pink-500 to-rose-400"
          : undefined,
      thumbnailLabel: input.board === "gallery" ? "COSPLAY SNAP" : undefined,
      imageUrl: input.imageUrls?.[0],
      imageUrls:
        input.imageUrls && input.imageUrls.length > 0
          ? input.imageUrls
          : undefined,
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

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedUrls = input.imageUrls
            ? await Promise.all(
                input.imageUrls.map((url) => uploadMediaImage(url, "community"))
              )
            : [];
          await supabase.from("community_posts").insert({
            id: newId,
            author_id: authUserId,
            board: input.board,
            title: input.title,
            content: input.content,
            tags: input.tags,
            image_urls: uploadedUrls,
            visibility: input.visibility,
          });
        })();
      }
    }

    showToast("타임라인에 새 글이 게시되었습니다.");
  };

  const updateCommunityPost: CosMeetContextValue["updateCommunityPost"] = (
    postId,
    patch
  ) => {
    if (
      !currentUser ||
      !communityPosts.some(
        (p) => p.id === postId && p.authorHandle === currentUser.handle
      )
    ) {
      return;
    }

    setCommunityPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              board: patch.board,
              title: patch.title,
              content: patch.content,
              tags: patch.tags,
              visibility: patch.visibility,
            }
          : p
      )
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("커뮤니티 글", supabase
          .from("community_posts")
          .update({
            board: patch.board,
            title: patch.title,
            content: patch.content,
            tags: patch.tags,
            visibility: patch.visibility,
          })
          .eq("id", postId)
          .eq("author_id", authUserId));
      }
    }

    showToast("게시글이 수정되었습니다.");
  };

  const deleteCommunityPost: CosMeetContextValue["deleteCommunityPost"] = (
    postId
  ) => {
    if (
      !currentUser ||
      !communityPosts.some(
        (p) => p.id === postId && p.authorHandle === currentUser.handle
      )
    ) {
      return;
    }

    setCommunityPosts((prev) => prev.filter((p) => p.id !== postId));

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("커뮤니티 글", supabase
          .from("community_posts")
          .delete()
          .eq("id", postId)
          .eq("author_id", authUserId));
      }
    }

    showToast("게시글이 삭제되었습니다.");
  };

  const toggleCommunityLike = (postId: string) => {
    let nextLiked = false;
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        nextLiked = !p.likedByMe;
        return {
          ...p,
          likedByMe: nextLiked,
          likeCount: nextLiked ? p.likeCount + 1 : Math.max(0, p.likeCount - 1),
        };
      })
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        if (nextLiked) {
          void syncChange("좋아요", supabase
            .from("community_likes")
            .upsert({ post_id: postId, user_id: authUserId }, { ignoreDuplicates: true }));
        } else {
          void syncChange("좋아요", supabase
            .from("community_likes")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", authUserId));
        }
      }
    }
  };

  const toggleCommunityRepost = (postId: string) => {
    let nextReposted = false;
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        nextReposted = !p.repostedByMe;
        const base = p.repostCount ?? 0;
        return {
          ...p,
          repostedByMe: nextReposted,
          repostCount: nextReposted ? base + 1 : Math.max(0, base - 1),
        };
      })
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        if (nextReposted) {
          void syncChange("리포스트", supabase
            .from("community_reposts")
            .upsert({ post_id: postId, user_id: authUserId }, { ignoreDuplicates: true }));
        } else {
          void syncChange("리포스트", supabase
            .from("community_reposts")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", authUserId));
        }
      }
    }
  };

  const toggleSaved = async (key: string) => {
    const removing = saved.includes(key);
    if (isLiveBackend) {
      if (isHydrating) return showToast("보관함을 불러오는 중이에요. 잠시 후 다시 시도해 주세요.");
      if (!authUserId) return setLoginModalOpen(true);
      const session = preferences.current;
      if (session.uid !== authUserId || session.pending.has(key)) return;
      session.pending.add(key);
      try {
        const client = getBrowserSupabaseClient();
        if (!client) throw new Error("Missing Supabase client");
        await persistSavedItem(client, authUserId, key, removing);
        if (session !== preferences.current) return;
        session.revision++;
      } catch {
        if (session === preferences.current) showToast("보관함을 변경하지 못했어요. 다시 시도해 주세요.");
        return;
      } finally {
        session.pending.delete(key);
      }
    }

    setSaved((prev) => {
      const others = prev.filter((item) => item !== key);
      return removing ? others : [key, ...others];
    });
    showToast(removing ? "보관함에서 뺐어요." : "보관함에 저장했어요.");
  };

  const addUserPortfolioPhoto: CosMeetContextValue["addUserPortfolioPhoto"] = (
    handle,
    photo
  ) => {
    const photoId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `sp-${Date.now()}`;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== handle) return u;
        return {
          ...u,
          showcasePhotos: [
            {
              id: photoId,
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

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedUrl = await uploadMediaImage(
            photo.imageUrl,
            "portfolio"
          );
          await supabase.from("user_portfolio_photos").insert({
            id: photoId,
            user_id: authUserId,
            title: photo.title,
            genre: photo.genre,
            caption: photo.caption,
            image_url: uploadedUrl,
          });
          setUsers((prev) =>
            prev.map((u) =>
              u.handle === handle
                ? {
                    ...u,
                    showcasePhotos: u.showcasePhotos.map((item) =>
                      item.id === photoId
                        ? { ...item, imageUrl: uploadedUrl }
                        : item
                    ),
                  }
                : u
            )
          );
        })();
      }
    }

    showToast("프로필 포트폴리오에 새 작업물·사진이 등록되었습니다.");
  };

  const removeUserPortfolioPhoto = (handle: string, photoIndex: number) => {
    const targetPhotoId = users.find((u) => u.handle === handle)
      ?.showcasePhotos[photoIndex]?.id;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== handle) return u;
        return {
          ...u,
          showcasePhotos: u.showcasePhotos.filter(
            (_, idx) => idx !== photoIndex
          ),
        };
      })
    );

    if (isLiveBackend && authUserId && targetPhotoId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("포트폴리오", supabase
          .from("user_portfolio_photos")
          .delete()
          .eq("id", targetPhotoId)
          .eq("user_id", authUserId));
      }
    }

    showToast("포트폴리오에서 사진이 삭제되었습니다.");
  };

  const updateUserPortfolioPhoto: CosMeetContextValue["updateUserPortfolioPhoto"] = (
    handle,
    photoId,
    patch
  ) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== handle) return u;
        return {
          ...u,
          showcasePhotos: u.showcasePhotos.map((item) =>
            item.id === photoId
              ? {
                  ...item,
                  title: patch.title,
                  genre: patch.genre,
                  caption: patch.caption,
                }
              : item
          ),
        };
      })
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("포트폴리오", supabase
          .from("user_portfolio_photos")
          .update({
            title: patch.title,
            genre: patch.genre,
            caption: patch.caption,
          })
          .eq("id", photoId)
          .eq("user_id", authUserId));
      }
    }

    showToast("포트폴리오 사진 정보가 수정되었습니다.");
  };

  const pinUserPortfolioPhoto: CosMeetContextValue["pinUserPortfolioPhoto"] = (
    handle,
    photoId
  ) => {
    let reorderedIds: string[] = [];
    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== handle) return u;
        const target = u.showcasePhotos.find((p) => p.id === photoId);
        if (!target) return u;
        const nextList = [
          target,
          ...u.showcasePhotos.filter((p) => p.id !== photoId),
        ];
        reorderedIds = nextList
          .map((p) => p.id)
          .filter((id): id is string => Boolean(id));
        return { ...u, showcasePhotos: nextList };
      })
    );

    if (isLiveBackend && authUserId && reorderedIds.length > 0) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void Promise.all(
          reorderedIds.map((id, idx) =>
            supabase
              .from("user_portfolio_photos")
              .update({ sort_order: idx })
              .eq("id", id)
              .eq("user_id", authUserId)
          )
        );
      }
    }

    showToast("대표 포트폴리오 사진으로 맨 앞에 고정했습니다.");
  };

  const deleteCommunityComment = (postId: string, commentId: string) => {
    if (!currentUser) return;
    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: p.comments.filter(
            (c) =>
              !(c.id === commentId && c.authorHandle === currentUser.handle)
          ),
        };
      })
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("댓글", supabase
          .from("community_comments")
          .delete()
          .eq("id", commentId)
          .eq("author_id", authUserId));
      }
    }

    showToast("댓글이 삭제되었습니다.");
  };

  const addCommunityComment = (postId: string, body: string) => {
    if (!isLoggedIn || !currentUser) {
      setLoginModalOpen(true);
      return;
    }
    const commentId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `c-${Date.now()}`;

    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments: [
            ...p.comments,
            {
              id: commentId,
              authorHandle: currentUser.handle,
              body,
              createdAt: "방금 전",
            },
          ],
        };
      })
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("댓글", supabase.from("community_comments").insert({
          id: commentId,
          post_id: postId,
          author_id: authUserId,
          body,
        }));
      }
    }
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

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("코스친소 끌올", supabase
          .from("users")
          .update({ bumped_at: new Date().toISOString() })
          .eq("id", authUserId));
      }
    }

    showToast("내 계정 홍보(코스친소) 카드가 최상단으로 끌올되었습니다!");
  };

  const updateUserVisibility = async (handle: string, visibility: VisibilityMode) => {
    if (isLiveBackend) {
      const client = getBrowserSupabaseClient();
      const session = preferences.current;
      if (!client || !authUserId || session.uid !== authUserId || currentUser?.handle !== handle) return;
      if (session.pending.has("visibility")) return;
      session.pending.add("visibility");
      try {
        const { error } = await client.from("users").update({ visibility })
          .eq("id", authUserId).select("id").single();
        if (error) throw error;
        if (session !== preferences.current) return;
      } catch {
        if (session === preferences.current) showToast("프로필 공개 범위를 변경하지 못했어요.");
        return;
      } finally {
        session.pending.delete("visibility");
      }
    }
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

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedUrl = await uploadMediaImage(avatarUrl, "avatars");
          await supabase
            .from("users")
            .update({ avatar_url: uploadedUrl })
            .eq("id", authUserId);
          setUsers((prev) =>
            prev.map((u) =>
              u.handle === handle ? { ...u, avatarUrl: uploadedUrl } : u
            )
          );
        })();
      }
    }

    showToast("프로필 사진이 변경되었습니다.");
  };

  const updateUserCover = (handle: string, coverUrl: string | null) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.handle === handle ? { ...u, coverUrl: coverUrl ?? undefined } : u
      )
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedUrl = coverUrl
            ? await uploadMediaImage(coverUrl, "covers")
            : null;
          await supabase
            .from("users")
            .update({ cover_url: uploadedUrl })
            .eq("id", authUserId);
          setUsers((prev) =>
            prev.map((u) =>
              u.handle === handle
                ? { ...u, coverUrl: uploadedUrl ?? undefined }
                : u
            )
          );
        })();
      }
    }

    showToast(
      coverUrl
        ? "프로필 커버 배너가 변경되었습니다."
        : "커버 배너가 기본값으로 초기화되었습니다."
    );
  };

  const openApplicationModal = (target: ApplicationModalTarget) => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    if (
      target.partnerHandle === currentUser?.handle ||
      proProfiles.some(
        (p) =>
          p.userHandle === target.partnerHandle &&
          p.createdBy === currentUser?.handle
      )
    ) {
      showToast("본인에게는 문의를 보낼 수 없어요.");
      return;
    }
    setApplicationTarget({
      ...target,
      openChatUrl: sanitizeExternalUrl(target.openChatUrl),
    });
  };

  const closeApplicationModal = () => setApplicationTarget(null);

  const submitApplication = (formSummary: string) => {
    if (!applicationTarget || !currentUser) return "";
    if (applicationTarget.contextType === "team" && applicationTarget.schedule && applicationTarget.schedule < koreaDate()) {
      closeApplicationModal();
      showToast("일정이 끝난 팀코예요.");
      return "";
    }
    const existing = chatRooms.find(
      (r) =>
        r.partnerHandle === applicationTarget.partnerHandle &&
        r.contextLink === applicationTarget.contextLink &&
        r.contextTitle === applicationTarget.contextTitle
    );
    const nowLabel = new Date().toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (existing) {
      const msgId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `m-${Date.now()}`;

      setChatRooms((prev) =>
        prev.map((r) =>
          r.id === existing.id
            ? {
                ...r,
                messages: [
                  ...r.messages,
                  {
                    id: msgId,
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

      if (isLiveBackend && authUserId) {
        const supabase = getBrowserSupabaseClient();
        if (supabase) {
          void syncChange("지원서 전송", supabase.from("chat_messages").insert({
            id: msgId,
            room_id: existing.id,
            sender_id: authUserId,
            body: formSummary,
            is_application_form: true,
          }));
        }
      }

      setApplicationTarget(null);
      showToast(
        isLiveBackend
          ? "1:1 채팅방으로 지원·의뢰서를 전송했습니다."
          : "이 탭의 채팅방에 지원·의뢰서를 추가했어요."
      );
      return existing.id;
    }

    const newRoomId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `room-${Date.now()}`;
    const firstMsgId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `m-${Date.now()}`;

    const newRoom: ChatRoom = {
      id: newRoomId,
      contextType: applicationTarget.contextType,
      contextTitle: applicationTarget.contextTitle,
      contextLink: applicationTarget.contextLink,
      partnerHandle: applicationTarget.partnerHandle,
      openChatUrl: sanitizeExternalUrl(applicationTarget.openChatUrl),
      matchConfirmed: false,
      reviewedByMe: false,
      messages: [
        {
          id: firstMsgId,
          senderHandle: currentUser.handle,
          body: formSummary,
          isApplicationForm: true,
          createdAt: nowLabel,
        },
      ],
    };
    setChatRooms((prev) => [newRoom, ...prev]);

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      const partner = getUserByHandle(applicationTarget.partnerHandle);
      if (supabase && partner) {
        void (async () => {
          const { error: roomErr } = await supabase.from("chat_rooms").insert({
            id: newRoomId,
            context_type: newRoom.contextType,
            context_title: newRoom.contextTitle,
            context_link: newRoom.contextLink,
            open_chat_url: newRoom.openChatUrl ?? null,
            participant_a: authUserId,
            participant_b: partner.id,
          });
          if (!roomErr) {
            await supabase.from("chat_messages").insert({
              id: firstMsgId,
              room_id: newRoomId,
              sender_id: authUserId,
              body: formSummary,
              is_application_form: true,
            });
          }
        })();
      }
    }

    setApplicationTarget(null);
    showToast(
      isLiveBackend
        ? "새 1:1 채팅방이 열리고 지원·의뢰서가 전송되었습니다."
        : "새 체험 채팅방에 지원·의뢰서를 추가했어요."
    );
    return newRoomId;
  };

  const sendChatMessage = (
    roomId: string,
    body: string,
    imageUrl?: string
  ) => {
    const trimmed = body.trim();
    if (!currentUser || (!trimmed && !imageUrl)) return;
    const msgId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `m-${Date.now()}`;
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
                  id: msgId,
                  senderHandle: currentUser.handle,
                  body: trimmed,
                  imageUrl,
                  createdAt: nowLabel,
                },
              ],
            }
          : r
      )
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void (async () => {
          const uploadedImg = imageUrl
            ? await uploadMediaImage(imageUrl, "chat")
            : null;
          const { error } = await supabase.from("chat_messages").insert({
            id: msgId,
            room_id: roomId,
            sender_id: authUserId,
            body: trimmed,
            image_url: uploadedImg,
            is_application_form: false,
          });
          if (error) {
            showToast("메시지 전송에 실패했습니다. 잠시 후 다시 시도해 주세요.");
            return;
          }
          if (uploadedImg && uploadedImg !== imageUrl) {
            setChatRooms((prev) =>
              prev.map((r) =>
                r.id === roomId
                  ? {
                      ...r,
                      messages: r.messages.map((m) =>
                        m.id === msgId ? { ...m, imageUrl: uploadedImg } : m
                      ),
                    }
                  : r
              )
            );
          }
        })();
      }
    }
  };

  const confirmChatMatch = (roomId: string) => {
    setChatRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, matchConfirmed: true } : r))
    );

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      if (supabase) {
        void syncChange("매칭 확정", supabase
          .from("chat_rooms")
          .update({ match_confirmed: true })
          .eq("id", roomId));
      }
    }

    showToast(
      "매칭이 확정되었습니다! 일정 완료 후 매너 키워드 후기를 남길 수 있어요."
    );
  };

  const submitMannerReview = (roomId: string, keywords: string[]) => {
    const room = chatRooms.find((r) => r.id === roomId);
    if (!room?.matchConfirmed || room.reviewedByMe || keywords.length === 0) {
      return;
    }

    setChatRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, reviewedByMe: true } : r))
    );

    setUsers((prev) =>
      prev.map((u) => {
        if (u.handle !== room.partnerHandle) return u;
        const nextBadges = u.mannerBadges.map((badge) => ({ ...badge }));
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

    if (isLiveBackend && authUserId) {
      const supabase = getBrowserSupabaseClient();
      const reviewee = getUserByHandle(room.partnerHandle);
      if (supabase && reviewee) {
        void syncChange("매너 평가", supabase.from("manner_reviews").insert({
          room_id: roomId,
          reviewer_id: authUserId,
          reviewee_id: reviewee.id,
          keywords,
        }));
      }
    }

    showToast(
      `@${room.partnerHandle}님에게 매너 후기가 반영되어 매너온도가 상승했습니다!`
    );
  };

  return (
    <CosMeetContext.Provider
      value={{
        backendMode,
        isHydrating,
        authUserId,
        isLoggedIn,
        currentUser,
        loginWithProvider,
        linkXIdentity,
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
        teamPosts: active,
        endedTeamPosts: ended,
        proProfiles,
        clientRequests,
        communityPosts,
        chatRooms,
        getUserByHandle,
        cycleSlotStatus,
        updateTeamSlot,
        createTeamPost,
        updateTeamPost,
        deleteTeamPost,
        createProProfile,
        updateProProfile,
        deleteProProfile,
        upsertPromoProfile,
        updateMyProfile,
        createClientRequest,
        updateClientRequest,
        deleteClientRequest,
        createCommunityPost,
        updateCommunityPost,
        deleteCommunityPost,
        toggleCommunityLike,
        toggleCommunityRepost,
        saved,
        toggleSaved,
        blockedHandles,
        isBlocked,
        blockUser,
        unblockUser,
        resetDemoSession,
        storageFailed:
          loginFailed ||
          themeFailed ||
          saveFailed ||
          blockFailed ||
          usersFailed ||
          teamPostsFailed ||
          proProfilesFailed ||
          clientRequestsFailed ||
          communityPostsFailed ||
          chatRoomsFailed,
        addCommunityComment,
        deleteCommunityComment,
        addUserPortfolioPhoto,
        updateUserPortfolioPhoto,
        pinUserPortfolioPhoto,
        removeUserPortfolioPhoto,
        bumpUserPromo,
        updateUserVisibility,
        updateUserAvatar,
        updateUserCover,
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
