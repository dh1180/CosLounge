import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const reportSchema = z.object({
  targetType: z
    .enum(["team", "pro", "user", "community", "chat", "other"])
    .default("other"),
  targetId: z.string().trim().max(120).optional(),
  targetLabel: z.string().trim().min(1).max(200),
  reason: z.enum([
    "noshow_fraud",
    "impersonation",
    "harassment",
    "nsfw_minor",
    "spam",
    "other",
  ]),
  details: z.string().trim().max(2000).default(""),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`report:${ip}`, 10, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "신고 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "잘못된 요청 형식입니다." },
      { status: 400 }
    );
  }

  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "신고 사유와 대상 정보를 올바르게 입력해 주세요." },
      { status: 400 }
    );
  }

  const { targetType, targetId, targetLabel, reason, details } = parsed.data;
  const supabase = await createServerSupabaseClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Anonymous reporters can submit a report but cannot read its row.
    const reportId = crypto.randomUUID();
    const { error } = await supabase
      .from("reports")
      .insert({
        id: reportId,
        reporter_id: user?.id ?? null,
        target_type: targetType,
        target_id: targetId ?? null,
        target_label: targetLabel,
        reason,
        details,
      });

    if (error) {
      return NextResponse.json(
        { error: "신고 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ok: true, reportId, persisted: true },
      { status: 201 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      reportId: `rep-${crypto.randomUUID().slice(0, 8)}`,
      persisted: false,
    },
    { status: 201 }
  );
}
