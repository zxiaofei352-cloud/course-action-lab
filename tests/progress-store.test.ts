import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

test("concurrent saves for different courses preserve both entries", async (t) => {
  const originalWorkingDirectory = process.cwd();
  const temporaryDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "course-action-lab-"));
  process.chdir(temporaryDirectory);

  t.after(async () => {
    process.chdir(originalWorkingDirectory);
    await fs.rm(temporaryDirectory, { recursive: true, force: true });
  });

  const { readProgress, saveProgress } = await import(
    `../src/lib/progress-store.ts?test=${randomUUID()}`
  );

  await Promise.all([
    saveProgress("course-one", { status: "understood", notes: "first" }),
    saveProgress("course-two", { status: "practiced", evidence: "second" }),
  ]);

  const progress = await readProgress();
  assert.deepEqual(Object.keys(progress).sort(), ["course-one", "course-two"]);
  assert.equal(progress["course-one"].notes, "first");
  assert.equal(progress["course-two"].evidence, "second");
});
