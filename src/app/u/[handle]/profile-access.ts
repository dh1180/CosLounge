import type { CosUser } from "@/lib/types";

type ProfileLookup = {
  backendMode: "supabase" | "demo";
  isHydrating: boolean;
  isLoggedIn: boolean;
  unavailable: readonly string[];
  currentUser: CosUser | null;
};

export function profileAccess(profileUser: CosUser | undefined, lookup: ProfileLookup) {
  const { backendMode, isHydrating, isLoggedIn, unavailable, currentUser } = lookup;
  if (isHydrating) return { status: "loading" } as const;
  if (unavailable.includes("snapshot") || unavailable.includes("users")) {
    return { status: "retry" } as const;
  }
  // RLS omits member-only rows for guests. Do not infer that a missing
  // row is a deleted account or disclose private attributes from an old read.
  if (!isLoggedIn && (profileUser ? profileUser.visibility !== "public" : backendMode === "supabase")) {
    return { status: "login" } as const;
  }
  const isMe = isLoggedIn && currentUser?.id === profileUser?.id;
  if (!profileUser || (!isMe && profileUser.onboardingCompleted === false)) {
    return { status: "missing" } as const;
  }
  const extrasAvailable = !unavailable.includes("profileExtras");
  return { status: "ready", profileUser, isMe, extrasAvailable, canEditDetails: isMe && extrasAvailable } as const;
}
