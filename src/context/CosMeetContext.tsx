"use client";

import { mascotImage } from "@/lib/mascots";
import { persistClientRequest, persistProProfile, persistTeamPost } from "@/lib/supabase/listings";
import type { SupabaseClient } from "@supabase/supabase-js";
import { upcoming, koreaDate, splitTeamPosts, untilKoreaMidnight } from "@/lib/events-data";
import type { EventSourceStatus } from "@/lib/events-data";
import { useBrowserState } from "./useBrowserState";
import { persistBlock, persistSavedItem } from "@/lib/supabase/preferences";
import { insertOnce, persistReaction, sendApplication } from "@/lib/supabase/conversation-writes";
import { addMessage, changedReaction, chatMessage, COMMENT_LIMIT, mergeRooms, MESSAGE_LIMIT, reactionQueue, remaining } from "@/lib/conversations";
import { canApplyToTeam } from "@/lib/team-eligibility";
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
import { persistProfile, type ProfileChange } from "@/lib/supabase/profile-writes";
import {
  normalizeSocialHandle,
  sanitizeExternalUrl,
  sanitizeRedirectPath,
  validateHandle,
} from "@/lib/security";
import { uploadMediaImage } from "@/lib/media-upload";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { usePathname } from "next/navigation";
import { fetchChatRooms, fetchProductionSnapshot, fetchThreadPage, needsChat, sectionsFor } from "@/lib/supabase/repository";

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
  loadComments: (postId: string) => Promise<void>;
  loadChatMessages: (roomId: string, refresh?: boolean) => Promise<void>;
  unavailable: string[];
  retrySnapshot: () => void;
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
  eventsSources: EventSourceStatus[];
  syncOfficialEvents: (silent?: boolean) => Promise<void>;
  users: CosUser[];
  teamPosts: TeamPost[];
  endedTeamPosts: TeamPost[];
  proProfiles: ProProfile[];
  clientRequests: ClientRequest[];
  communityPosts: CommunityPost[];
  chatRooms: ChatRoom[];

  getUserByHandle: (handle: string) => CosUser | undefined;
  cycleSlotStatus: (teamPostId: string, slotId: string) => Promise<boolean>;
  updateTeamSlot: (
    teamPostId: string,
    slotId: string,
    patch: { status?: SlotStatus; matchedHandle?: string | null; note?: string }
  ) => Promise<boolean>;
  createTeamPost: (input: {
    sourceXId?: string;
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
  }) => Promise<string | null>;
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
    },
    originalSlots?: TeamSlot[]
  ) => Promise<boolean>;
  deleteTeamPost: (postId: string) => Promise<boolean>;

  createProProfile: (input: {
    category: ProCategory;
    shopName: string;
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
  }) => Promise<boolean>;

  updateProProfile: (
    proId: string,
    patch: {
      shopName: string;
      paused: boolean;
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
  ) => Promise<boolean>;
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
    onboarding?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;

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
  }) => Promise<boolean>;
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
  ) => Promise<boolean>;
  deleteClientRequest: (reqId: string) => Promise<boolean>;

  createCommunityPost: (input: {
    id: string;
    board: CommunityBoardType;
    title: string;
    content: string;
    tags: string[];
    imageUrls?: string[];
    visibility: VisibilityMode;
  }) => Promise<boolean>;
  updateCommunityPost: (
    postId: string,
    patch: {
      board: CommunityBoardType;
      title: string;
      content: string;
      tags: string[];
      visibility: VisibilityMode;
    }
  ) => Promise<boolean>;
  deleteCommunityPost: (postId: string) => Promise<boolean>;
  toggleCommunityLike: (postId: string) => void;
  toggleCommunityRepost: (postId: string) => void;
  addCommunityComment: (postId: string, body: string, id: string) => Promise<boolean>;
  deleteCommunityComment: (postId: string, commentId: string) => Promise<boolean>;

  addUserPortfolioPhoto: (
    handle: string,
    photo: {
      id: string;
      title: string;
      genre: string;
      caption: string;
      imageUrl: string;
    }
  ) => Promise<boolean>;
  updateUserPortfolioPhoto: (
    handle: string,
    photoId: string,
    patch: { title: string; genre: string; caption: string }
  ) => Promise<boolean>;
  pinUserPortfolioPhoto: (handle: string, photoId: string) => Promise<boolean>;
  removeUserPortfolioPhoto: (handle: string, photoIndex: number) => Promise<boolean>;

  bumpUserPromo: (handle: string) => void;
  updateUserVisibility: (handle: string, visibility: VisibilityMode) => void;
  updateUserAvatar: (handle: string, avatarUrl: string) => Promise<boolean>;
  updateUserCover: (handle: string, coverUrl: string | null) => Promise<boolean>;

  applicationTarget: ApplicationModalTarget | null;
  openApplicationModal: (target: ApplicationModalTarget) => void;
  closeApplicationModal: () => void;
  submitApplication: (formSummary: string, id: string) => Promise<string>;

  sendChatMessage: (roomId: string, body: string, id: string, imageUrl?: string) => Promise<boolean>;
  confirmChatMatch: (roomId: string) => Promise<boolean>;
  submitMannerReview: (roomId: string, keywords: string[]) => Promise<boolean>;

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
  const pathname = usePathname();
  const [snapshotPath, setSnapshotPath] = useState("");
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [reload, setReload] = useState(0);
  const backendMode = getBackendMode();
  const isLiveBackend = backendMode === "supabase";

  const [demoLoggedIn, setDemoLoggedIn, loginFailed] = useBrowserState(
    "demo-login",
    true,
    isBoolean,
    "sessionStorage",
    !isLiveBackend
  );
  const preferences = useRef({ uid: null as string | null, revision: 0, blockRevision: 0, profileRevision: 0, teamRevision: 0, proRevision: 0, requestRevision: 0, communityRevision: 0, pending: new Set<string>() });
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [loading, setIsHydrating] = useState<boolean>(isLiveBackend);
  const isHydrating = loading || (isLiveBackend && pathname !== snapshotPath);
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
  const [eventsSources, setEventsSources] = useState<EventSourceStatus[]>([]);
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

  // Only an opened thread needs its body. Keep messages received during the request.
  const loadThread = async (kind: "comments" | "messages", id: string, refresh = false) => {
    if (!isLiveBackend) return;
    const client = getBrowserSupabaseClient();
    const session = preferences.current;
    const key = kind + ":" + id;
    const post = kind === "comments" ? communityPosts.find(p => p.id === id) : undefined;
    const room = kind === "messages" ? chatRooms.find(r => r.id === id) : undefined;
    if (!client || session.pending.has(key) || (!post && !room)) return;
    const cursor = refresh ? undefined : post
      ? post.comments.filter(c => c.sentAt).at(-1)
      : room && room.messages.length > 1 ? room.messages.find(m => m.sentAt) : undefined;
    session.pending.add(key);
    try {
      const page = await fetchThreadPage(client, kind, id, usersRef.current, cursor);
      if (preferences.current !== session) return;
      if (post) {
        setCommunityPosts(prev => prev.map(p => {
          if (p.id !== id) return p;
          const comments = [...new Map([...p.comments, ...page.comments].map(c => [c.id, c])).values()]
            .sort((a, b) => (a.sentAt ?? "~").localeCompare(b.sentAt ?? "~") || a.id.localeCompare(b.id));
          return { ...p, comments, hasMoreComments: page.more, commentCount: page.more ? p.commentCount : comments.length };
        }));
      } else {
        setChatRooms(prev => prev.map(r => {
          if (r.id !== id) return r;
          const messages = [...new Map([...r.messages, ...page.messages].map(m => [m.id, m])).values()]
            .sort((a, b) => (a.sentAt ?? "~").localeCompare(b.sentAt ?? "~") || a.id.localeCompare(b.id));
          return { ...r, messages, hasEarlier: refresh && r.messages.length > page.messages.length
            ? r.hasEarlier : page.more };
        }));
      }
    } catch {
      if (preferences.current === session) showToast("내용을 불러오지 못했어요. 다시 시도해 주세요.");
    } finally {
      session.pending.delete(key);
    }
  };
  const loadComments = (postId: string) => loadThread("comments", postId);
  const loadChatMessages = (roomId: string, refresh?: boolean) => loadThread("messages", roomId, refresh);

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
        preferences.current = { uid, revision: 0, blockRevision: 0, profileRevision: 0, teamRevision: 0, proRevision: 0, requestRevision: 0, communityRevision: 0, pending: new Set() };
        setApplicationTarget(null);
        setLoginModalOpen(false);
        setUnavailable([]);
        setUsers(EMPTY_USERS);
        setChatRooms(EMPTY_CHAT_ROOMS);
        setCommunityPosts(EMPTY_COMMUNITY_POSTS);
        setProProfiles(EMPTY_PRO_PROFILES);
        setTeamPosts(EMPTY_TEAM_POSTS);
        setClientRequests(EMPTY_CLIENT_REQUESTS);
        setSaved(EMPTY_STRINGS);
        setBlockedHandles(EMPTY_STRINGS);
        setIsHydrating(true);
      }
      setAuthUserId(uid);
      const { revision, blockRevision, profileRevision, teamRevision, proRevision, requestRevision, communityRevision } = preferences.current;
      // Clear the old account synchronously, but only query after the auth callback releases its lock.
      await new Promise<void>(resolve => window.setTimeout(resolve, 0));
      if (cancelled || current !== request) return;
      try {
        const snapshot = await fetchProductionSnapshot(supabase, uid, pathname);
        if (cancelled || current !== request) return;
        setUnavailable(snapshot.failed);
        const ok = (key: string) => !snapshot.failed.includes(key);
        // A role change, photo edit or handle change can finish while this read is in flight.
        // Restart with the committed identity so other sections cannot restore an old handle.
        if (profileRevision !== preferences.current.profileRevision || proRevision !== preferences.current.proRevision) {
          setReload(n => n + 1);
          return;
        }
        // Never reuse a previously visible profile when the current read fails.
        setUsers(ok("users") ? snapshot.users : EMPTY_USERS);
        if (ok("teams") && teamRevision === preferences.current.teamRevision) setTeamPosts(snapshot.teamPosts);
        if (ok("pros") && proRevision === preferences.current.proRevision) setProProfiles(snapshot.proProfiles);
        if (ok("requests") && requestRevision === preferences.current.requestRevision) setClientRequests(snapshot.clientRequests);
        if (ok("community") && sectionsFor(pathname).community && communityRevision === preferences.current.communityRevision) {
          setCommunityPosts((previous) => {
            const byId = new Map(previous.map((post) => [post.id, post]));
            return snapshot.communityPosts.map((fresh) => {
              const prior = byId.get(fresh.id);
              if (!prior?.comments.length || prior.commentCount !== fresh.commentCount) return fresh;
              return { ...fresh, comments: prior.comments, hasMoreComments: prior.hasMoreComments };
            });
          });
        }
        if (ok("chat") && uid) {
          setChatRooms((previous) => mergeRooms(previous, snapshot.chatRooms));
        }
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
      } catch {
        if (!cancelled && current === request) {
          setUsers(EMPTY_USERS);
          setUnavailable(["snapshot"]);
        }
      } finally {
        if (!cancelled && current === request) {
          setSnapshotPath(pathname);
          setIsHydrating(false);
        }
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!cancelled && request === 0) void hydrate(data.user?.id ?? null);
    }).catch(() => {
      if (!cancelled && request === 0) void hydrate(null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (request > 0 && (session?.user.id ?? null) === preferences.current.uid &&
          (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED" || event === "SIGNED_IN")) return;
      void hydrate(session?.user?.id ?? null);
    });

    return () => {
      cancelled = true;
      authSub.subscription.unsubscribe();
    };
  }, [
    isLiveBackend,
    pathname,
    reload,
    setBlockedHandles,
    setChatRooms,
    setClientRequests,
    setCommunityPosts,
    setProProfiles,
    setSaved,
    setTeamPosts,
    setUsers,
  ]);

  // The publication contains messages, not rooms. If a first message arrives
  // before we know the room, read its metadata through the participant policy.
  const chatEnabled = needsChat(pathname);
  const findActiveRoom = React.useEffectEvent((roomId: string) => chatRooms.find((r) => r.id === roomId));
  const refreshOpenThread = React.useEffectEvent((rooms: ChatRoom[]) => {
    if (pathname !== "/chat") return;
    const selected = new URLSearchParams(window.location.search).get("room");
    const room = rooms.find((r) => r.id === selected) ?? rooms[0];
    if (room && !blockedHandles.includes(room.partnerHandle.replace(/^@/, "").toLowerCase())) {
      void loadChatMessages(room.id, true);
    }
  });
  useEffect(() => {
    if (!isLiveBackend || !authUserId || !chatEnabled || isHydrating) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;
    let active = true;
    let subscribed = false;
    const current = () => active && preferences.current.uid === authUserId;
    const refresh = async (includeHistory: boolean) => {
      if (!current()) return;
      try {
        const rooms = await fetchChatRooms(client, authUserId, usersRef.current);
        if (!current()) return;
        setChatRooms((prev) => mergeRooms(prev, rooms));
        if (includeHistory) refreshOpenThread(rooms);
      } catch {
        if (current()) showToast("채팅 목록을 새로 불러오지 못했어요. 잠시 후 다시 확인해 주세요.");
      }
    };

    const channel = client.channel("coslounge-chat-" + authUserId)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => {
        if (!current()) return;
        const row = payload.new;
        const room = findActiveRoom(row.room_id);
        if (!room) {
          void refresh(false);
          return;
        }
        const sender = usersRef.current.find((u) => u.id === row.sender_id);
        const message = chatMessage(row.id, sender?.handle ?? room.partnerHandle, row.body,
          row.created_at, row.image_url ?? undefined, row.is_application_form);
        setChatRooms((prev) => addMessage(prev, room.id, message));
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          // Close the gap between the initial snapshot and the live subscription.
          void refresh(subscribed);
          subscribed = true;
        }
      });
    const onReturn = () => {
      if (document.visibilityState === "visible") void refresh(true);
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("online", onReturn);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("online", onReturn);
      void client.removeChannel(channel);
    };
  }, [isLiveBackend, authUserId, chatEnabled, isHydrating, setChatRooms]);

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
      setEventsSources(data.sources ?? []);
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
          setEventsSources(data.sources ?? []);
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
          (target?.contextType === "team" || target?.contextType === "request") &&
          target.schedule && target.schedule < nextDay ? null : target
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
        }).catch(() => showToast("소셜 로그인에 연결하지 못했어요. 잠시 후 다시 시도해 주세요."));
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

  const logout = async () => {
    if (isLiveBackend) {
      const supabase = getBrowserSupabaseClient();
      const session = preferences.current;
      if (!supabase || session.pending.has("logout")) return;
      session.pending.add("logout");
      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        // SIGNED_OUT normally clears the whole snapshot. Recheck if navigation interrupted it.
        if (preferences.current === session) setReload(n => n + 1);
        if (!preferences.current.uid) showToast("로그아웃되었습니다.");
      } catch {
        if (preferences.current === session) showToast("로그아웃하지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
      } finally {
        session.pending.delete("logout");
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

  // Defer local changes and navigation until the whole write succeeds.
  const saveListing = async (
    key: string,
    label: string,
    write: (client: SupabaseClient, uid: string) => Promise<void>
  ) => {
    if (!isLiveBackend) return true;
    const session = preferences.current;
    const client = getBrowserSupabaseClient();
    if (!client || !authUserId || session.uid !== authUserId || isHydrating) {
      showToast("로그인 상태를 확인한 후 다시 시도해 주세요.");
      return false;
    }
    if (session.pending.has(key)) return false;
    session.pending.add(key);
    try {
      await write(client, authUserId);
      if (session !== preferences.current) return false;
      if (key.startsWith("team:")) session.teamRevision++;
      else if (key.startsWith("request:")) session.requestRevision++;
      else session.proRevision++;
      return true;
    } catch (error) {
      if (session === preferences.current) {
        showToast(error && typeof error === "object" && "code" in error && error.code === "40001"
          ? "다른 화면에서 배역이 변경됐어요. 최신 배역을 확인한 후 다시 수정해 주세요."
          : `${label}에 실패했어요. 잠시 후 다시 시도해 주세요.`);
      }
      return false;
    } finally {
      session.pending.delete(key);
    }
  };

  const updateTeamSlot: CosMeetContextValue["updateTeamSlot"] = async (
    teamPostId, slotId, patch
  ) => {
    const post = teamPosts.find(p => p.id === teamPostId && p.authorHandle === currentUser?.handle);
    const slot = post?.slots.find(s => s.id === slotId);
    if (!post || !slot) return false;

    const status = patch.status ?? slot.status;
    const matchedHandle = status !== "filled" ? undefined
      : patch.matchedHandle === undefined ? slot.matchedHandle
      : patch.matchedHandle?.trim().replace(/^@+/, "") || undefined;
    const next = { ...slot, status, matchedHandle, note: patch.note ?? slot.note };
    const ok = await saveListing("team:" + teamPostId, "배역 저장", async (client) => {
      const { data, error } = await client.from("team_slots").update({
        status,
        matched_handle: matchedHandle ?? null,
        ...(matchedHandle && matchedHandle === slot.matchedHandle && slot.status === "filled"
          ? {} : { matched_user_id: matchedHandle ? getUserByHandle(matchedHandle)?.id ?? null : null }),
        ...(patch.note !== undefined ? { note: patch.note } : {}),
      }).eq("id", slotId).eq("team_post_id", teamPostId)
        .eq("status", slot.status).select("id").single();
      if (error || data?.id !== slotId) throw error ?? new Error("Missing slot");
    });
    if (!ok) return false;
    setTeamPosts(prev => prev.map(p => p.id !== teamPostId ? p : {
      ...p, slots: p.slots.map(s => s.id === slotId ? next : s),
    }));
    showToast("모집 슬롯 정보가 업데이트되었습니다.");
    return true;
  };

  const cycleSlotStatus: CosMeetContextValue["cycleSlotStatus"] = async (teamPostId, slotId) => {
    const slot = teamPosts.find(p => p.id === teamPostId)?.slots.find(s => s.id === slotId);
    if (!slot) return false;
    const order: SlotStatus[] = ["open", "pending", "filled"];
    return updateTeamSlot(teamPostId, slotId, {
      status: order[(order.indexOf(slot.status) + 1) % order.length],
    });
  };

  const listingId = (prefix: string) =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${prefix}-${Date.now()}`;

  const saveTeam = (post: TeamPost, previous?: TeamPost) =>
    saveListing("team:" + (previous?.id ?? "new"), "팀코 모집글 저장", async (client, uid) => {
      if (post.coverImage && post.coverImage !== previous?.coverImage) {
        post.coverImage = await uploadMediaImage(post.coverImage, "team");
      }
      await persistTeamPost(client, uid, post, previous);
    });

  const createTeamPost: CosMeetContextValue["createTeamPost"] = async (input) => {
    if (!currentUser || !input.slots.length) return null;
    const gradients = [
      "from-rose-600 via-pink-500 to-rose-400",
      "from-zinc-900 via-zinc-700 to-rose-600",
      "from-slate-800 via-zinc-700 to-rose-500",
    ];
    const post: TeamPost = {
      ...input,
      id: listingId("tp"),
      authorHandle: currentUser.handle,
      eventId: input.eventId || undefined,
      openChatUrl: sanitizeExternalUrl(input.openChatUrl),
      bannerGradient: gradients[teamPosts.length % gradients.length],
      createdAt: "방금 전",
      slots: input.slots.map((s, i) => ({
        ...s, id: listingId("sl-new-" + i),
        matchedHandle: s.status === "filled" ? s.matchedHandle?.trim().replace(/^@+/, "") || undefined : undefined,
      })),
    };
    if (!await saveTeam(post)) return null;
    setTeamPosts(prev => [post, ...prev.filter(p => p.id !== post.id)]);
    showToast("새 팀코 모집글과 캐릭터 슬롯이 등록되었습니다!");
    return post.id;
  };

  const updateTeamPost: CosMeetContextValue["updateTeamPost"] = async (postId, patch, originalSlots) => {
    const existing = teamPosts.find(p => p.id === postId && p.authorHandle === currentUser?.handle);
    if (!existing || !patch.slots.length) return false;
    const post: TeamPost = {
      ...existing,
      ...patch,
      eventId: patch.eventId || undefined,
      openChatUrl: sanitizeExternalUrl(patch.openChatUrl),
      coverImage: patch.coverImage === null ? undefined : patch.coverImage ?? existing.coverImage,
      slots: patch.slots.map((s, i) => ({
        ...s,
        id: existing.slots.some(prev => prev.id === s.id) ? s.id : listingId("sl-edit-" + i),
        matchedHandle: s.status === "filled" ? s.matchedHandle?.trim().replace(/^@+/, "") || undefined : undefined,
      })),
    };
    if (!await saveTeam(post, originalSlots ? { ...existing, slots: originalSlots } : existing)) return false;
    setTeamPosts(prev => prev.map(p => p.id === postId ? post : p));
    showToast("팀코 모집글이 수정되었습니다.");
    return true;
  };

  const deleteTeamPost: CosMeetContextValue["deleteTeamPost"] = async (postId) => {
    if (!teamPosts.some(p => p.id === postId && p.authorHandle === currentUser?.handle)) return false;
    const ok = await saveListing("team:" + postId, "모집글 삭제", async (client, uid) => {
      const { data, error } = await client.from("team_posts").delete()
        .eq("id", postId).eq("author_id", uid).select("id").single();
      if (error || data?.id !== postId) throw error ?? new Error("Missing team");
    });
    if (!ok) return false;
    setTeamPosts(prev => prev.filter(p => p.id !== postId));
    showToast("팀코 모집글이 삭제되었습니다.");
    return true;
  };

  const createProProfile: CosMeetContextValue["createProProfile"] = async (input) => {
    if (!currentUser) return false;
    const shopName = input.shopName.trim();
    if (!shopName) {
      showToast("활동명이나 샵 이름을 입력해 주세요.");
      return false;
    }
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

    const coverPreview = input.coverImage || mascotImage(input.category);

    const newProfile: ProProfile = {
      id: listingId("pro"),
      shopName,
      paused: false,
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
          title: `${shopName} 대표 포트폴리오`,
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
    const ok = await saveListing("pro:new", "작업자 프로필 등록", async (client, uid) => {
      if (input.coverImage) newProfile.coverImage = await uploadMediaImage(input.coverImage, "portfolio");
      await persistProProfile(client, uid, newProfile, {
        openChatUrl: safeOpenChat,
        xHandle: currentUser.xVerified ? undefined : normalizedX,
      });
    });
    if (!ok) return false;

    setUsers((prev) => {
      const exists = prev.find((u) => u.handle === normalizedHandle);
      if (exists) {
        const mergedRoles = [
          ...exists.roles.filter(r => r !== "spectator" && r !== input.category), input.category,
        ];
        return prev.map((u) =>
          u.handle === normalizedHandle
            ? {
                ...u,
                roles: mergedRoles,
                xHandle: u.xVerified ? u.xHandle : normalizedX || u.xHandle,
                openChatUrl: safeOpenChat || u.openChatUrl,
              }
            : u
        );
      }
      if (isLiveBackend) return prev;
      const newUser: CosUser = {
        id: `u-pro-${Date.now()}`,
        handle: normalizedHandle,
        nickname: shopName,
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

    setProProfiles(prev => [newProfile, ...prev.filter(p => p.id !== newProfile.id)]);
    showToast("작업자 프로필이 등록되었습니다!");
    return true;
  };

  const updateProProfile: CosMeetContextValue["updateProProfile"] = async (proId, patch) => {
    const existing = proProfiles.find(p =>
      p.id === proId && (p.createdBy ?? p.userHandle) === currentUser?.handle
    );
    if (!existing) return false;
    if (!patch.shopName.trim()) {
      showToast("활동명이나 샵 이름을 입력해 주세요.");
      return false;
    }
    const profile: ProProfile = {
      ...existing,
      ...patch,
      shopName: patch.shopName.trim(),
      visibility: patch.visibility ?? existing.visibility,
      coverImage: patch.coverImage ?? existing.coverImage,
    };
    const ok = await saveListing("pro:" + proId, "작업자 프로필 수정", async (client, uid) => {
      if (profile.coverImage && profile.coverImage !== existing.coverImage) {
        profile.coverImage = await uploadMediaImage(profile.coverImage, "portfolio");
      }
      await persistProProfile(client, uid, profile);
    });
    if (!ok) return false;
    setProProfiles(prev => prev.map(p => p.id === proId ? profile : p));
    showToast(profile.paused ? "휴식 중으로 저장했어요. 신규 의뢰 접수가 중단됩니다." : "작업자 프로필을 저장했어요.");
    return true;
  };

  const deleteProProfile: CosMeetContextValue["deleteProProfile"] = async (proId) => {
    if (!proProfiles.some(p =>
      p.id === proId && (p.createdBy ?? p.userHandle) === currentUser?.handle
    )) return false;
    const ok = await saveListing("pro:" + proId, "작업자 프로필 삭제", async (client, uid) => {
      const { data, error } = await client.from("pro_profiles").delete()
        .eq("id", proId).eq("user_id", uid).select("id").single();
      if (error || data?.id !== proId) throw error ?? new Error("Missing profile");
    });
    if (!ok) return false;
    setProProfiles(prev => prev.filter(p => p.id !== proId));
    showToast("작업자 프로필이 삭제되었습니다.");
    return true;
  };

  const saveProfile = async (
    input: Parameters<CosMeetContextValue["updateMyProfile"]>[0],
    change: ProfileChange
  ) => {
    if (!currentUser) return { ok: false, error: "로그인이 필요합니다." };
    if (isLiveBackend && (isHydrating || authUserId !== currentUser.id)) {
      return { ok: false, error: "로그인 상태를 확인한 후 다시 시도해 주세요." };
    }
    if (isLiveBackend && change !== "onboarding" && currentUser.onboardingCompleted !== true) {
      return { ok: false, error: "먼저 가입 프로필 설정을 완료해 주세요." };
    }
    if (isLiveBackend && unavailable.includes("profileExtras")) {
      return { ok: false, error: "기존 프로필을 모두 불러온 후 다시 저장해 주세요." };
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

    const importing = change === "import";
    const onboarding = change === "onboarding";
    const patch: Partial<CosUser> = {
      ...(!importing ? {
        handle: nextHandle,
        ageGroup: input.ageGroup,
        visibility: input.visibility,
      } : {}),
      nickname: cleanNickname,
      bio: input.bio.trim(),
      region: input.region.trim() || currentUser.region,
      roles: input.roles.length > 0 ? input.roles : currentUser.roles,
      mainGenres: input.mainGenres,
      ...(!currentUser.xVerified && !onboarding ? {
        xHandle: normalizeSocialHandle(input.xHandle, "x"),
      } : {}),
      ...(change === "edit" ? {
        instaHandle: normalizeSocialHandle(input.instaHandle, "instagram"),
        openChatUrl: sanitizeExternalUrl(input.openChatUrl),
      } : {}),
      tendency: onboarding
        ? { ...currentUser.tendency, headline: input.bio.trim() }
        : {
            ...input.tendency,
            avoidNotes: input.tendency.avoidNotes.trim(),
            headline: input.tendency.headline.trim(),
          },
      ...(onboarding ? { onboardingCompleted: true } : {}),
      ...(importing ? { bumpedAt: "방금 전 등록" } : {}),
    };

    if (isLiveBackend) {
      const client = getBrowserSupabaseClient();
      if (!client) return { ok: false, error: "인증 서버에 연결할 수 없습니다." };
      const session = preferences.current;
      if (session.uid !== currentUser.id || session.pending.has("profile")) {
        return { ok: false, error: "프로필을 확인 중입니다. 잠시 후 다시 시도해 주세요." };
      }
      session.pending.add("profile");
      try {
        await persistProfile(client, currentUser, { ...currentUser, ...patch }, change);
        if (session !== preferences.current) return { ok: false, error: "로그인 정보가 변경되었습니다." };
      } catch (error) {
        const conflict = typeof error === "object" && error !== null &&
          "code" in error && error.code === "23505";
        return {
          ok: false,
          error: conflict
            ? "이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요."
            : "프로필을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        };
      } finally {
        session.pending.delete("profile");
      }
    }

    preferences.current.profileRevision++;
    setUsers((prev) => {
      const updated = prev.map((u) => u.id === currentUser.id ? { ...u, ...patch } : u);
      return importing ? [...updated.filter(u => u.id === currentUser.id), ...updated.filter(u => u.id !== currentUser.id)] : updated;
    });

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

    if (!onboarding) showToast(importing ? "코스친소 프로필 카드가 업데이트되었습니다!" : "프로필이 수정되었습니다.");
    return { ok: true, handle: nextHandle };
  };

  const updateMyProfile: CosMeetContextValue["updateMyProfile"] = (input) =>
    saveProfile(input, "edit");

  const upsertPromoProfile: CosMeetContextValue["upsertPromoProfile"] = async (input) => {
    if (!currentUser) return { ok: false, error: "로그인이 필요합니다." };
    return saveProfile({
      ...input,
      handle: input.onboarding ? input.handle : currentUser.handle,
      xHandle: input.xHandle ?? currentUser.xHandle,
      tendency: {
        playStyle: input.playStyle,
        socialTags: input.socialTags,
        avoidNotes: currentUser.tendency.avoidNotes,
        headline: input.headline,
      },
    }, input.onboarding ? "onboarding" : "import");
  };

  const createClientRequest: CosMeetContextValue["createClientRequest"] = async input => {
    if (!currentUser) return false;
    const request: ClientRequest = {
      ...input,
      id: listingId("req"),
      authorHandle: currentUser.handle,
      eventId: input.eventId || undefined,
      status: "open",
      createdAt: "방금 전",
    };
    const ok = await saveListing("request:new", "구인글 등록", (client, uid) =>
      persistClientRequest(client, uid, { action: "create", request })
    );
    if (!ok) return false;
    setClientRequests(prev => [request, ...prev.filter(r => r.id !== request.id)]);
    showToast("구인 게시글이 등록되었습니다!");
    return true;
  };

  const updateClientRequest: CosMeetContextValue["updateClientRequest"] = async (id, patch) => {
    if (!currentUser || !clientRequests.some(r => r.id === id && r.authorHandle === currentUser.handle)) return false;
    const ok = await saveListing("request:" + id, "구인글 변경", (client, uid) =>
      persistClientRequest(client, uid, { action: "edit", id, patch })
    );
    if (!ok) return false;
    setClientRequests(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));
    showToast(patch.status === "closed" ? "구인글이 마감 처리되었습니다."
      : patch.status === "open" ? "구인글이 다시 구인 중으로 변경되었습니다." : "구인글이 수정되었습니다.");
    return true;
  };

  const deleteClientRequest: CosMeetContextValue["deleteClientRequest"] = async id => {
    if (!currentUser || !clientRequests.some(r => r.id === id && r.authorHandle === currentUser.handle)) return false;
    const ok = await saveListing("request:" + id, "구인글 삭제", (client, uid) =>
      persistClientRequest(client, uid, { action: "delete", id })
    );
    if (!ok) return false;
    setClientRequests(prev => prev.filter(r => r.id !== id));
    showToast("구인글이 삭제되었습니다.");
    return true;
  };

  // Only reflect a completed write in this user's view. A late response from a
  // previous login must not clear another user's draft or append private data.
  const commitInteraction = async (
    label: string,
    write: (client: SupabaseClient, uid: string) => Promise<void>
  ) => {
    if (!isLoggedIn || !currentUser) {
      setLoginModalOpen(true);
      return false;
    }
    if (!isLiveBackend) return true;
    const session = preferences.current;
    try {
      const client = getBrowserSupabaseClient();
      if (!client || !authUserId || session.uid !== authUserId || currentUser.id !== authUserId) {
        throw new Error("No active session");
      }
      await write(client, authUserId);
      if (pathname === "/community") session.communityRevision++;
      return session === preferences.current;
    } catch {
      if (session === preferences.current) {
        showToast(label + "에 실패했어요. 다시 시도해 주세요.");
      }
      return false;
    }
  };

  const createCommunityPost: CosMeetContextValue["createCommunityPost"] = async (input) => {
    if (!currentUser || (!input.content && !input.imageUrls?.length)) return false;
    let imageUrls = input.imageUrls ?? [];
    const saved = await commitInteraction("게시글 등록", async (client, uid) => {
      const uploads = await Promise.all(imageUrls.map((url) => uploadMediaImage(url, "community")));
      if (uploads.some((url) => !url || url.startsWith("data:"))) throw new Error("Upload failed");
      const receipt = await insertOnce(client, "community_posts", {
        id: input.id, author_id: uid, board: input.board, title: input.title,
        content: input.content, tags: input.tags, image_urls: uploads, visibility: input.visibility,
      });
      imageUrls = receipt.image_urls ?? uploads;
    });
    if (!saved) return false;
    const post: CommunityPost = {
      ...input, authorHandle: currentUser.handle, imageUrls, imageUrl: imageUrls[0],
      likeCount: 0, likedByMe: false, repostCount: 0, repostedByMe: false,
      bookmarkedByMe: false, createdAt: "방금 전", comments: [],
    };
    setCommunityPosts((prev) => prev.some((p) => p.id === post.id) ? prev : [post, ...prev]);
    showToast("타임라인에 새 글이 게시되었습니다.");
    return true;
  };

  const updateCommunityPost: CosMeetContextValue["updateCommunityPost"] = async (postId, patch) => {
    if (!currentUser || !communityPosts.some((p) => p.id === postId && p.authorHandle === currentUser.handle)) return false;
    const saved = await commitInteraction("게시글 수정", async (client, uid) => {
      const { error } = await client.from("community_posts").update(patch)
        .eq("id", postId).eq("author_id", uid).select("id").single();
      if (error) throw error;
    });
    if (!saved) return false;
    setCommunityPosts((prev) => prev.map((p) => p.id === postId ? { ...p, ...patch } : p));
    showToast("게시글이 수정되었습니다.");
    return true;
  };

  const deleteCommunityPost = async (postId: string) => {
    if (!currentUser || !communityPosts.some((p) => p.id === postId && p.authorHandle === currentUser.handle)) return false;
    const saved = await commitInteraction("게시글 삭제", async (client, uid) => {
      const { error } = await client.from("community_posts").delete()
        .eq("id", postId).eq("author_id", uid).select("id").single();
      if (error) throw error;
    });
    if (!saved) return false;
    setCommunityPosts((prev) => prev.filter((p) => p.id !== postId));
    showToast("게시글이 삭제되었습니다.");
    return true;
  };

  const [queueReaction] = useState(reactionQueue);
  const toggleReaction = async (postId: string, kind: "like" | "repost") => {
    if (!isLoggedIn || !currentUser || (isLiveBackend && !authUserId)) {
      setLoginModalOpen(true);
      return;
    }
    const post = communityPosts.find((p) => p.id === postId);
    if (!post) return;
    const session = preferences.current;
    const confirmed = Boolean(kind === "like" ? post.likedByMe : post.repostedByMe);
    try {
      await queueReaction(currentUser.id + ":" + kind + ":" + postId, confirmed, (desired) => {
        if (session !== preferences.current) return;
        session.communityRevision++;
        setCommunityPosts((prev) => prev.map((p) => p.id === postId ? changedReaction(p, kind, desired) : p));
      }, async (desired) => {
        if (!isLiveBackend) return;
        const client = getBrowserSupabaseClient();
        if (!client || !authUserId || session !== preferences.current) throw new Error("Session changed");
        await persistReaction(client, authUserId, postId, kind, desired);
      });
    } catch {
      if (session === preferences.current) showToast("반응을 저장하지 못했어요. 다시 시도해 주세요.");
    }
  };
  const toggleCommunityLike = (id: string) => void toggleReaction(id, "like");
  const toggleCommunityRepost = (id: string) => void toggleReaction(id, "repost");

  const toggleSaved = async (key: string) => {
    const removing = saved.includes(key);
    if (isLiveBackend) {
      if (isHydrating) return showToast("보관함을 불러오는 중이에요. 잠시 후 다시 시도해 주세요.");
      if (!authUserId) return setLoginModalOpen(true);
      if (unavailable.includes("saved") || unavailable.includes("snapshot")) {
        return showToast("보관함을 다시 불러온 후 변경해 주세요.");
      }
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

  const addUserPortfolioPhoto: CosMeetContextValue["addUserPortfolioPhoto"] = async (
    handle, { id, imageUrl: source, ...details }
  ) => {
    if (!currentUser || currentUser.handle !== handle || !source) return false;
    let imageUrl = source;
    const saved = await commitInteraction("포트폴리오 등록", async (client, uid) => {
      const { persistPortfolio } = await import("@/lib/supabase/photo-writes");
      imageUrl = await uploadMediaImage(source, "portfolio");
      await persistPortfolio(client, uid, id, { type: "add", details, url: imageUrl });
    });
    if (!saved) return false;
    const photo = { id, ...details, imageUrl, gradient: "from-rose-500 to-pink-500", createdAt: "방금 전" };
    preferences.current.profileRevision++;
    setUsers(prev => prev.map(u => u.id !== currentUser.id ? u : {
      ...u, showcasePhotos: [photo, ...u.showcasePhotos.filter(item => item.id !== id)],
    }));
    showToast("포트폴리오에 사진을 올렸어요.");
    return true;
  };

  const removeUserPortfolioPhoto: CosMeetContextValue["removeUserPortfolioPhoto"] = async (handle, photoIndex) => {
    if (!currentUser || currentUser.handle !== handle) return false;
    const photo = currentUser.showcasePhotos.filter(p => p.imageUrl)[photoIndex];
    if (!photo) return false;
    const saved = await commitInteraction("포트폴리오 사진 삭제", async (client, uid) => {
      if (!photo.id) throw new Error("Missing portfolio id");
      const { persistPortfolio } = await import("@/lib/supabase/photo-writes");
      await persistPortfolio(client, uid, photo.id, { type: "remove" });
    });
    if (!saved) return false;
    preferences.current.profileRevision++;
    setUsers(prev => prev.map(u => u.id !== currentUser.id ? u : {
      ...u, showcasePhotos: u.showcasePhotos.filter(item => photo.id ? item.id !== photo.id : item !== photo),
    }));
    showToast("포트폴리오에서 사진을 삭제했어요.");
    return true;
  };

  const updateUserPortfolioPhoto: CosMeetContextValue["updateUserPortfolioPhoto"] = async (handle, id, details) => {
    if (!currentUser || currentUser.handle !== handle) return false;
    const saved = await commitInteraction("포트폴리오 정보 수정", async (client, uid) => {
      const { persistPortfolio } = await import("@/lib/supabase/photo-writes");
      await persistPortfolio(client, uid, id, { type: "edit", details });
    });
    if (!saved) return false;
    preferences.current.profileRevision++;
    setUsers(prev => prev.map(u => u.id !== currentUser.id ? u : {
      ...u, showcasePhotos: u.showcasePhotos.map(item => item.id === id ? { ...item, ...details } : item),
    }));
    showToast("포트폴리오 사진 정보를 수정했어요.");
    return true;
  };

  const pinUserPortfolioPhoto: CosMeetContextValue["pinUserPortfolioPhoto"] = async (handle, id) => {
    if (!currentUser || currentUser.handle !== handle) return false;
    const saved = await commitInteraction("대표 사진 변경", async (client, uid) => {
      const { persistPortfolio } = await import("@/lib/supabase/photo-writes");
      await persistPortfolio(client, uid, id, { type: "pin" });
    });
    if (!saved) return false;
    preferences.current.profileRevision++;
    setUsers(prev => prev.map(u => {
      if (u.id !== currentUser.id) return u;
      const photo = u.showcasePhotos.find(item => item.id === id);
      if (!photo) return u;
      return { ...u, showcasePhotos: [photo, ...u.showcasePhotos.filter(item => item.id !== id)] };
    }));
    showToast("대표 포트폴리오 사진으로 맨 앞에 고정했어요.");
    return true;
  };

  const deleteCommunityComment = async (postId: string, commentId: string) => {
    const post = communityPosts.find((p) => p.id === postId);
    if (!currentUser || !post?.comments.some((c) => c.id === commentId && c.authorHandle === currentUser.handle)) return false;
    const saved = await commitInteraction("댓글 삭제", async (client, uid) => {
      const { error } = await client.from("community_comments").delete()
        .eq("id", commentId).eq("post_id", postId).eq("author_id", uid).select("id").single();
      if (error) throw error;
    });
    if (!saved) return false;
    setCommunityPosts((prev) => prev.map((p) => {
      if (p.id !== postId || !p.comments.some((c) => c.id === commentId)) return p;
      return {
        ...p, comments: p.comments.filter((c) => c.id !== commentId),
        commentCount: Math.max(0, (p.commentCount ?? p.comments.length) - 1),
      };
    }));
    showToast("댓글이 삭제되었습니다.");
    return true;
  };

  const addCommunityComment = async (postId: string, body: string, id: string) => {
    if (!currentUser) {
      setLoginModalOpen(true);
      return false;
    }
    const text = body.trim();
    if (!text || remaining(text, COMMENT_LIMIT) < 0) return false;
    const saved = await commitInteraction("댓글 등록", async (client, uid) => {
      await insertOnce(client, "community_comments", {
        id, post_id: postId, author_id: uid, body: text,
      });
    });
    if (!saved) return false;
    setCommunityPosts((prev) => prev.map((p) => {
      if (p.id !== postId || p.comments.some((c) => c.id === id)) return p;
      return {
        ...p, commentCount: (p.commentCount ?? p.comments.length) + 1,
        comments: [...p.comments, { id, authorHandle: currentUser.handle, body: text, createdAt: "방금 전" }],
      };
    }));
    return true;
  };

  const bumpUserPromo = async (handle: string) => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    if (!currentUser || currentUser.handle !== handle) return;
    const session = preferences.current;
    if (session.pending.has("promo-bump")) return;
    session.pending.add("promo-bump");
    const saved = await commitInteraction("코스친소 끌올", async (client, uid) => {
      const { data, error } = await client.from("users")
        .update({ bumped_at: new Date().toISOString() }).eq("id", uid).select("id").single();
      if (error || data?.id !== uid) throw new Error("Promotion failed");
    }).finally(() => session.pending.delete("promo-bump"));
    if (!saved || preferences.current !== session) return;
    preferences.current.profileRevision++;
    setUsers((prev) => {
      const target = prev.find((u) => u.handle === handle);
      if (!target) return prev;
      const updated = { ...target, bumpedAt: "방금 전 끌올됨" };
      return [updated, ...prev.filter((u) => u.handle !== handle)];
    });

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
    preferences.current.profileRevision++;
    setUsers((prev) =>
      prev.map((u) => (u.handle === handle ? { ...u, visibility } : u))
    );

    showToast(
      visibility === "public"
        ? "프로필이 전체 공개(검색·링크 미리보기 허용)로 변경되었습니다."
        : "프로필이 로그인 회원 전용 공개로 변경되었습니다."
    );
  };

  const updateProfileImage = async (handle: string, field: "avatar_url" | "cover_url", source: string | null) => {
    if (!currentUser || currentUser.handle !== handle) return false;
    const avatar = field === "avatar_url";
    let url = source;
    const saved = await commitInteraction(avatar ? "프로필 사진 변경" : "프로필 커버 변경", async (client, uid) => {
      const { persistProfileImage } = await import("@/lib/supabase/photo-writes");
      url = source ? await uploadMediaImage(source, avatar ? "avatars" : "covers") : null;
      await persistProfileImage(client, uid, field, url);
    });
    if (!saved) return false;
    const patch = avatar ? { avatarUrl: url ?? undefined } : { coverUrl: url ?? undefined };
    preferences.current.profileRevision++;
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, ...patch } : u));
    showToast(avatar ? "프로필 사진을 변경했어요." : url ? "프로필 커버를 변경했어요." : "프로필 커버를 초기화했어요.");
    return true;
  };

  const updateUserAvatar = (handle: string, url: string) => updateProfileImage(handle, "avatar_url", url);
  const updateUserCover = (handle: string, url: string | null) => updateProfileImage(handle, "cover_url", url);

  const openApplicationModal = (target: ApplicationModalTarget) => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      return;
    }
    if (!currentUser || !target.partnerHandle || isBlocked(target.partnerHandle)) {
      showToast("지금은 이 상대에게 문의할 수 없어요.");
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

  const submitApplication = async (formSummary: string, id: string) => {
    if (!applicationTarget || !currentUser || !formSummary.trim()) return "";
    if (remaining(formSummary, MESSAGE_LIMIT) < 0) {
      showToast("지원서 전체를 2,000자 이내로 줄여 주세요.");
      return "";
    }
    const target = applicationTarget;
    if (target.contextType === "request" && target.schedule && target.schedule < koreaDate()) {
      showToast("이미 일정이 지난 구인글이에요.");
      return "";
    }
    if (target.contextType === "team") {
      const team = teamPosts.find((post) => "/team/" + post.id === target.contextLink);
      if (!team || team.authorHandle !== target.partnerHandle || team.targetDate < koreaDate()) {
        showToast("일정이 끝났거나 찾을 수 없는 팀코예요.");
        return "";
      }
      if (currentUser.onboardingCompleted === false || !canApplyToTeam(team.ageLimit, currentUser.ageGroup, currentUser.onboardingCompleted)) {
        showToast("프로필 설정과 팀코 지원 연령 조건을 확인해 주세요.");
        return "";
      }
    }
    const partner = getUserByHandle(target.partnerHandle);
    if (isBlocked(target.partnerHandle) || target.partnerHandle === currentUser.handle || (isLiveBackend && !partner)) {
      showToast("지금은 이 상대에게 문의할 수 없어요.");
      return "";
    }
    const existing = chatRooms.find((room) =>
      room.partnerHandle === target.partnerHandle && room.contextType === target.contextType &&
      room.contextLink === target.contextLink && room.contextTitle === target.contextTitle
    );
    let roomId = existing?.id ?? "room-" + id;
    let sentAt = new Date().toISOString();
    const saved = await commitInteraction("지원·의뢰서 전송", async (client) => {
      if (!partner) throw new Error("Recipient missing");
      const receipt = await sendApplication(client, id, partner.id, formSummary, target);
      roomId = receipt.roomId;
      sentAt = receipt.sentAt;
    });
    if (!saved) return "";
    const message = chatMessage(id, currentUser.handle, formSummary, sentAt, undefined, true);
    setChatRooms((prev) => addMessage(prev, roomId, message, {
      id: roomId, contextType: target.contextType, contextTitle: target.contextTitle,
      contextLink: target.contextLink, partnerHandle: target.partnerHandle,
      openChatUrl: sanitizeExternalUrl(target.openChatUrl), matchConfirmed: false,
      reviewedByMe: false, messages: [], hasEarlier: isLiveBackend,
    }));
    setApplicationTarget(null);
    showToast(isLiveBackend ? "지원·의뢰서를 전송했습니다." : "이 탭의 채팅방에 지원·의뢰서를 추가했어요.");
    return roomId;
  };

  const sendChatMessage = async (roomId: string, body: string, id: string, imageUrl?: string) => {
    const trimmed = body.trim();
    const room = chatRooms.find((r) => r.id === roomId);
    if (!currentUser || !room || isBlocked(room.partnerHandle) || (!trimmed && !imageUrl)) return false;
    if (remaining(trimmed, MESSAGE_LIMIT) < 0) return false;
    let sentAt = new Date().toISOString();
    let uploaded = imageUrl;
    const saved = await commitInteraction("메시지 전송", async (client, uid) => {
      uploaded = imageUrl ? await uploadMediaImage(imageUrl, "chat") : undefined;
      if (imageUrl && (!uploaded || uploaded.startsWith("data:"))) throw new Error("Upload failed");
      const receipt = await insertOnce(client, "chat_messages", {
        id, room_id: roomId, sender_id: uid, body: trimmed, image_url: uploaded ?? null, is_application_form: false,
      });
      sentAt = receipt.created_at ?? sentAt;
      uploaded = receipt.image_url ?? uploaded;
    });
    if (!saved) return false;
    const message = chatMessage(id, currentUser.handle, trimmed, sentAt, uploaded);
    setChatRooms((prev) => addMessage(prev, roomId, message));
    return true;
  };

  const confirmChatMatch = async (roomId: string) => {
    const saved = await commitInteraction("매칭 확정", async (client) => {
      const { error } = await client.from("chat_rooms").update({ match_confirmed: true })
        .eq("id", roomId).select("id").single();
      if (error) throw error;
    });
    if (!saved) return false;
    setChatRooms((prev) => prev.map((r) => r.id === roomId ? { ...r, matchConfirmed: true } : r));
    showToast("매칭이 확정되었습니다! 일정 완료 후 매너 키워드 후기를 남길 수 있어요.");
    return true;
  };

  const submitMannerReview = async (roomId: string, keywords: string[]) => {
    const room = chatRooms.find((r) => r.id === roomId);
    if (!room?.matchConfirmed || room.reviewedByMe || keywords.length === 0) return false;
    const saved = await commitInteraction("매너 후기 등록", async (client, uid) => {
      const reviewee = getUserByHandle(room.partnerHandle);
      if (!reviewee) throw new Error("Recipient missing");
      const { error } = await client.from("manner_reviews").insert({
        room_id: roomId, reviewer_id: uid, reviewee_id: reviewee.id, keywords,
      });
      if (error) throw error;
    });
    if (!saved) return false;
    setChatRooms((prev) => prev.map((r) => r.id === roomId ? { ...r, reviewedByMe: true } : r));

    preferences.current.profileRevision++;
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

    showToast(`@${room.partnerHandle}님에게 매너 후기가 반영되었습니다.`);
    return true;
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
        eventsSources,
        syncOfficialEvents,
        users: users.filter(user => user.onboardingCompleted !== false),
        unavailable,
        retrySnapshot: () => setReload(n => n + 1),
        loadComments,
        loadChatMessages,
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
