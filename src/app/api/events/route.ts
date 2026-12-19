import { NextResponse } from "next/server";
import { officialSchedule } from "@/lib/official-schedule";

export async function GET() {
  const start = performance.now();
  const schedule = await officialSchedule();
  return NextResponse.json(schedule, {
    headers: {
      "Cache-Control": "no-store",
      "Server-Timing": "schedule;dur=" + (performance.now() - start).toFixed(1),
    },
  });
}
