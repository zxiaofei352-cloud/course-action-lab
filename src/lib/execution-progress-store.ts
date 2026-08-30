import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  ExecutionProgressEntry,
  ExecutionProgressMap,
  ExecutionStatus,
} from "./types";

const DATA_FILE = path.join(process.cwd(), "data", "execution-progress.json");
const VALID_STATUSES = new Set<ExecutionStatus>([
  "not_started",
  "in_progress",
  "needs_practice",
  "passed",
]);
let pendingWrite: Promise<void> = Promise.resolve();

export async function readExecutionProgress(): Promise<ExecutionProgressMap> {
  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content) as ExecutionProgressMap;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export async function saveExecutionProgress(
  stepId: string,
  input: {
    status: string;
    evidence?: string;
    learnerNote?: string;
    capabilityGap?: string;
    remediation?: string;
  },
): Promise<ExecutionProgressEntry> {
  if (!stepId || !VALID_STATUSES.has(input.status as ExecutionStatus)) {
    throw new Error("学习步骤或执行状态无效。");
  }

  const evidence = input.evidence?.trim() ?? "";
  const learnerNote = input.learnerNote?.trim() ?? "";
  const capabilityGap = input.capabilityGap?.trim() ?? "";
  const remediation = input.remediation?.trim() ?? "";

  if (input.status === "passed" && !evidence) {
    throw new Error("标记为“完成，可继续”时，必须填写证据。");
  }
  if (input.status === "needs_practice" && (!capabilityGap || !remediation)) {
    throw new Error("需要针对性练习时，必须填写能力缺口和最小补练动作。");
  }

  const entry: ExecutionProgressEntry = {
    status: input.status as ExecutionStatus,
    evidence,
    learnerNote,
    capabilityGap,
    remediation,
    updatedAt: new Date().toISOString(),
  };

  const write = pendingWrite.then(async () => {
    const allProgress = await readExecutionProgress();
    allProgress[stepId] = entry;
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
