import { NextResponse } from "next/server";
import {
  APP_VERSION,
  getBackendMode,
  getStorageMode,
  isSupabaseConfigured,
} from "@/lib/env";
import { createPublicSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = getBackendMode();
  const storage = getStorageMode();
  let database: "connected" | "unconfigured" | "error" = "unconfigured";

  if (isSupabaseConfigured()) {
    try {
      const supabase = createPublicSupabaseClient();
      if (supabase) {
        const { error } = await supabase
          .from("events")
          .select("slug")
          .limit(1);
        database = error ? "error" : "connected";
      }
    } catch {
      database = "error";
    }
  }

  const healthy = database !== "error";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "coslounge",
      version: APP_VERSION,
      mode,
      storage,
      database,
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
