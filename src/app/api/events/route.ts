import { NextResponse } from "next/server";
import { officialSchedule } from "@/lib/official-schedule";

export async function GET() {
  return NextResponse.json(await officialSchedule());
}
