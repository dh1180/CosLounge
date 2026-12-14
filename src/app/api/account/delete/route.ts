import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security";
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
          "서버 계정 삭제 권한(SUPABASE_SERVICE_ROLE_KEY)이 구성되지 않았습니다. 고객센터 이메일로 탈퇴를 요청해 주세요.",
      },
      { status: 503 }
    );
  }

  // Clean up user's uploaded media files in Supabase Storage before deleting auth record
  const folders = ["avatars", "covers", "portfolio", "team", "community", "chat"];
  await Promise.allSettled(
    folders.map(async (folder) => {
      const prefix = `uploads/${user.id}/${folder}`;
      const { data: files } = await admin.storage
        .from("coslounge-media")
        .list(prefix, { limit: 200 });
      if (files && files.length > 0) {
        const paths = files
          .filter((item) => item.name)
          .map((item) => `${prefix}/${item.name}`);
        if (paths.length > 0) {
          await admin.storage.from("coslounge-media").remove(paths);
        }
      }
    })
  );

  // Revoke active sessions first before deleting user (per Supabase Auth security best practices)
  await supabase.auth.signOut({ scope: "global" });

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json(
      { error: "계정 삭제 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    message: "회원 탈퇴 및 개인정보 파기가 완료되었습니다.",
  });
}
