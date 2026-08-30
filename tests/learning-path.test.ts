import assert from "node:assert/strict";
import test from "node:test";
import { buildExecutionSteps, getCurrentExecutionStep } from "../src/lib/execution.ts";
import { parseLearningPathMarkdown } from "../src/lib/learning-path.ts";
import type { ExecutionProgressEntry, ExecutionProgressMap, ProgressMap } from "../src/lib/types.ts";
import { makeLearningPathMarkdown } from "./learning-path-fixture.ts";

function entry(status: ExecutionProgressEntry["status"]): ExecutionProgressEntry {
  return {
    status,
    evidence: status === "passed" ? "evidence" : "",
    learnerNote: "",
    capabilityGap: status === "needs_practice" ? "specific gap" : "",
    remediation: status === "needs_practice" ? "smallest practice" : "",
    updatedAt: "2026-08-29T00:00:00.000Z",
  };
}

test("parses the strict Learning Path contract and course priorities", () => {
  const learningPath = parseLearningPathMarkdown(makeLearningPathMarkdown());

  assert.equal(learningPath.courses.length, 25);
  assert.equal(learningPath.courses[0].priority, "CORE");
  assert.equal(learningPath.courses[1].priority, "SKIM");
  assert.equal(learningPath.courses[2].priority, "OPTIONAL");
  assert.equal(learningPath.phases.length, 5);
  assert.equal(learningPath.practices.length, 5);
  assert.equal(learningPath.sessions.length, 3);
  assert.match(learningPath.earlyExitRule, /new task/);
  assert.match(learningPath.finalChallengeCriteria, /Can I transfer it/);
});

test("fails loudly when a required field is missing", () => {
  const markdown = makeLearningPathMarkdown().replace(
    "- **Completion Criteria**：Phase 3 completion criteria",
    "",
  );

  assert.throws(
    () => parseLearningPathMarkdown(markdown),
    /Learning Path parse error: Phase 3 is missing Completion Criteria/,
  );
});

test("selects the current step with deterministic progression", () => {
  const learningPath = parseLearningPathMarkdown(makeLearningPathMarkdown());
  const steps = buildExecutionSteps(learningPath);

  assert.deepEqual(steps.map((step) => step.id), [
    "session-1",
    "session-2",
    "session-3",
    "p2",
    "p3",
    "p4",
    "p5",
  ]);
  assert.equal(steps[0].phaseCompletionCriteria, "Phase 1 completion criteria");
  assert.equal(steps[0].completionCriteria, "Session 1 completion");
  assert.match(steps.at(-1)?.completionCriteria ?? "", /Can I verify it/);
  assert.equal(getCurrentExecutionStep(steps, {})?.id, "session-1");
  assert.equal(getCurrentExecutionStep(steps, { "session-1": entry("passed") })?.id, "session-2");
  assert.equal(getCurrentExecutionStep(steps, { "session-1": entry("in_progress") })?.id, "session-1");
  assert.equal(getCurrentExecutionStep(steps, { "session-1": entry("needs_practice") })?.id, "session-1");
});

test("a passed phase boundary supports Early Exit without a separate status", () => {
  const steps = buildExecutionSteps(parseLearningPathMarkdown(makeLearningPathMarkdown()));
  assert.equal(getCurrentExecutionStep(steps, { "session-3": entry("passed") })?.id, "p2");
});

test("legacy course progress and OPTIONAL resources do not affect progression", () => {
  const learningPath = parseLearningPathMarkdown(makeLearningPathMarkdown());
  const steps = buildExecutionSteps(learningPath);
  const legacyProgress: ProgressMap = {
    "2026-01-03-optional-course": {
      status: "practiced",
      evidence: "legacy evidence",
      notes: "legacy note",
      updatedAt: "2026-08-29T00:00:00.000Z",
    },
  };

  assert.equal(legacyProgress["2026-01-03-optional-course"].notes, "legacy note");
  assert.equal(
    getCurrentExecutionStep(steps, legacyProgress as unknown as ExecutionProgressMap)?.id,
    "session-1",
  );
  assert.equal(learningPath.courses.find((course) => course.courseKey === "01-03")?.priority, "OPTIONAL");
});

test("represents the P4 external prerequisite", () => {
  const steps = buildExecutionSteps(parseLearningPathMarkdown(makeLearningPathMarkdown()));
  const p4 = steps.find((step) => step.id === "p4");

  assert.match(p4?.prerequisite ?? "", /prepared externally/);
  assert.match(p4?.prerequisite ?? "", /not been generated/);
});
