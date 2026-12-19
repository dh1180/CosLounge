import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient, createServerSupabaseClient } from "@/lib/supabase/server";
import {
  checkRateLimit,
  getClientIp,
  validateHandle,
  literalHandlePattern,
} from "@/lib/security";
import { INITIAL_USERS } from "@/lib/mock-data";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`check-handle:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { available: false, reason: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." },
      { status: 429 }
    );
  }

  const raw = request.nextUrl.searchParams.get("handle") || "";
  const validation = validateHandle(raw);
  if (!validation.ok) {
    return NextResponse.json({
      available: false,
      handle: validation.handle,
      reason: validation.reason,
    });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    const taken = INITIAL_USERS.some(
      (u) => u.handle.toLowerCase() === validation.handle.toLowerCase()
    );
    return NextResponse.json({
      available: !taken,
      handle: validation.handle,
      reason: taken ? "이미 사용 중인 아이디입니다." : undefined,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Reserved handles on incomplete profiles may be hidden by the public read policy.
  const lookup = user ? createAdminSupabaseClient() ?? supabase : supabase;
  const { data: existing, error } = await lookup
    .from("users")
    .select("id")
    .ilike("handle", literalHandlePattern(validation.handle))
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { available: false, reason: "아이디 중복 확인 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  const takenByOther = Boolean(existing && existing.id !== user?.id);
  return NextResponse.json({
    available: !takenByOther,
    handle: validation.handle,
    reason: takenByOther ? "이미 사용 중인 아이디입니다." : undefined,
  });
}
