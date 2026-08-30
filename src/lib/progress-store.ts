import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { CourseStatus, ProgressEntry, ProgressMap } from "./types";

const DATA_FILE = path.join(process.cwd(), "data", "progress.json");
const VALID_STATUSES = new Set<CourseStatus>(["not_started", "understood", "practiced"]);
let pendingWrite: Promise<void> = Promise.resolve();

export async function readProgress(): Promise<ProgressMap> {
  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content) as ProgressMap;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export async function saveProgress(
  courseId: string,
  input: { status: string; evidence?: string; notes?: string },
): Promise<ProgressEntry> {
  if (!courseId || !VALID_STATUSES.has(input.status as CourseStatus)) {
    throw new Error("课程或学习状态无效。");
  }

  const evidence = input.evidence?.trim() ?? "";
  const notes = input.notes?.trim() ?? "";
  if (input.status === "practiced" && !evidence) {
    throw new Error("标记为“已实践”时，必须填写证据。");
  }

  const entry: ProgressEntry = {
    status: input.status as CourseStatus,
    evidence,
    notes,
    updatedAt: new Date().toISOString(),
  };

  const write = pendingWrite.then(async () => {
    const allProgress = await readProgress();
    allProgress[courseId] = entry;
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

    const temporaryFile = `${DATA_FILE}.${process.pid}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporaryFile, `${JSON.stringify(allProgress, null, 2)}\n`, "utf8");
      await fs.rename(temporaryFile, DATA_FILE);
    } catch (error) {
      await fs.rm(temporaryFile, { force: true }).catch(() => undefined);
      throw error;
    }

    return entry;
  });

  pendingWrite = write.then(
    () => undefined,
    () => undefined,
  );
  return write;
}
