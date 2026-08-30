import { saveProgress } from "@/lib/progress-store";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      courseId?: string;
      status?: string;
      evidence?: string;
      notes?: string;
    };
    const entry = await saveProgress(body.courseId ?? "", {
      status: body.status ?? "",
      evidence: body.evidence,
      notes: body.notes,
    });
    return NextResponse.json({ ok: true, entry });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "保存失败。" },
      { status: 400 },
    );
  }
}
