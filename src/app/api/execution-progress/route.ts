import { getCourseArchiveDir } from "@/lib/courses";
import { buildExecutionSteps } from "@/lib/execution";
import { saveExecutionProgress } from "@/lib/execution-progress-store";
import { getLearningPathPath, readLearningPath } from "@/lib/learning-path";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      stepId?: string;
      status?: string;
      evidence?: string;
      learnerNote?: string;
      capabilityGap?: string;
      remediation?: string;
    };

    const archiveDir = getCourseArchiveDir();
    const learningPath = await readLearningPath(getLearningPathPath(archiveDir));
    const validStepIds = new Set(buildExecutionSteps(learningPath).map((step) => step.id));
    if (!body.stepId || !validStepIds.has(body.stepId)) {
      throw new Error("学习步骤无效或不属于当前学习路径。");
    }

    const entry = await saveExecutionProgress(body.stepId, {
      status: body.status ?? "",
      evidence: body.evidence,
      learnerNote: body.learnerNote,
      capabilityGap: body.capabilityGap,
      remediation: body.remediation,
    });
    return NextResponse.json({ ok: true, entry });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "保存失败。" },
      { status: 400 },
    );
  }
}
