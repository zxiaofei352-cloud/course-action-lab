import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

test("execution progress validates evidence and preserves targeted remediation", async (t) => {
  const originalWorkingDirectory = process.cwd();
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "course-action-execution-"));
  process.chdir(temporaryDirectory);

  t.after(async () => {
    process.chdir(originalWorkingDirectory);
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
  });

  const { readExecutionProgress, saveExecutionProgress } = await import(
    `../src/lib/execution-progress-store.ts?test=${randomUUID()}`
  );

  await assert.rejects(
    saveExecutionProgress("session-1", { status: "passed", evidence: "" }),
    /必须填写证据/,
  );

  await saveExecutionProgress("session-1", {
    status: "needs_practice",
    capabilityGap: "验收标准写得太晚",
    remediation: "只练习为一个小需求预先写三条标准",
    learnerNote: "不重做整个 Session",
  });
  await saveExecutionProgress("session-2", {
    status: "passed",
    evidence: "notes/session-2.md",
  });

  const progress = await readExecutionProgress();
  assert.equal(progress["session-1"].status, "needs_practice");
  assert.equal(progress["session-1"].capabilityGap, "验收标准写得太晚");
  assert.equal(progress["session-1"].remediation, "只练习为一个小需求预先写三条标准");
  assert.equal(progress["session-2"].evidence, "notes/session-2.md");
});
