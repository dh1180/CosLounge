import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { deleteAccountAndMedia, r2MediaStore, supabaseMediaStore } from "@/lib/account-media";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export async function DELETE(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`delete-account:${ip}`, 5, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." },
      { status: 429 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      mode: "demo",
      message: "체험 세션이 초기화되었습니다.",
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "로그인 상태를 확인할 수 없습니다." },
      { status: 401 }
    );
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "지금은 계정 삭제를 처리할 수 없습니다. 고객센터 이메일로 탈퇴를 요청해 주세요.",
      },
      { status: 503 }
    );
  }

  let mediaRemoved = false;
  try {
    const stores = [supabaseMediaStore(admin, user.id)];
    const r2 = r2MediaStore(user.id);
    if (r2) stores.push(r2);
    await deleteAccountAndMedia(stores, async () => {
      mediaRemoved = true;
      const { data, error } = await admin.auth.admin.deleteUser(user.id);
      if (error || data.user?.id !== user.id) throw new Error("Account deletion not confirmed");
    });
  } catch {
    // Keep the session for retry. Already deleted objects are safe to skip.
    return NextResponse.json(
      { ok: false, error: mediaRemoved
        ? "업로드 파일은 삭제했지만 계정 삭제를 확인하지 못했습니다. 다시 시도해 주세요."
        : "업로드 파일 삭제를 완료하지 못해 탈퇴를 중단했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 503 }
    );
  }

  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  return NextResponse.json({
    ok: true,
    mode: "supabase",
    message: "회원 계정과 업로드 파일을 삭제했습니다.",
  });
}
