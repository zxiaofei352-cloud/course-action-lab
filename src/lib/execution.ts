import type {
  ExecutionProgressMap,
  ExecutionStep,
  LearningPath,
} from "./types";

export function buildExecutionSteps(learningPath: LearningPath): ExecutionStep[] {
  const phaseOne = learningPath.phases[0];
  const practiceOne = learningPath.practices[0];
  const phaseOneBoundaryId = learningPath.sessions.at(-1)?.id;
  if (!phaseOne || !practiceOne || !phaseOneBoundaryId) {
    throw new Error("Learning Path execution error: Phase 1 is incomplete");
  }

  const sessions: ExecutionStep[] = learningPath.sessions.map((session) => ({
    id: session.id,
    kind: "session",
    label: `Session ${session.number}`,
    title: session.title,
    phaseId: phaseOne.id,
    phaseTitle: phaseOne.title,
    phaseGoal: phaseOne.goal,
    phaseBoundaryId: phaseOneBoundaryId,
    courseKeys: [...new Set(session.learn.match(/\b(?:0[1-9]|1[0-2])-\d{2}\b/g) ?? [])],
    learn: session.learn,
    extract: session.extract,
    task: session.practice,
    learnerMustDecide: session.learnerMustDecide,
    aiCanHelp: practiceOne.aiCanHelp,
    verification: session.verify,
    completionCriteria: session.completion,
    phaseCompletionCriteria: phaseOne.completionCriteria,
    evidenceGuidance: session.completion,
    failureChallenge: practiceOne.failureChallenge,
  }));

  const practices = learningPath.phases.slice(1).map((phase) => {
    const practice = learningPath.practices.find((candidate) => candidate.id === phase.practiceId);
    if (!practice) throw new Error(`Learning Path execution error: ${phase.id} references missing ${phase.practiceId}`);

    const isFinalChallenge = practice.id === "p5";
    return {
      id: practice.id,
      kind: "practice" as const,
      label: practice.id.toUpperCase(),
      title: practice.title,
      phaseId: phase.id,
      phaseTitle: phase.title,
      phaseGoal: phase.goal,
      phaseBoundaryId: practice.id,
      courseKeys: phase.courseKeys,
      learn: phase.courses,
      task: practice.task,
      learnerMustDecide: practice.learnerMustDecide,
      aiCanHelp: practice.aiCanHelp,
      verification: isFinalChallenge ? learningPath.finalChallengeCriteria : practice.verification,
      completionCriteria: isFinalChallenge
        ? learningPath.finalChallengeCriteria
        : phase.completionCriteria,
      phaseCompletionCriteria: isFinalChallenge
        ? learningPath.finalChallengeCriteria
        : phase.completionCriteria,
      evidenceGuidance: practice.evidence,
      failureChallenge: practice.failureChallenge,
      prerequisite: practice.prerequisite,
    };
  });

  return [...sessions, ...practices];
}

export function getCurrentExecutionStep(
  steps: ExecutionStep[],
  progress: ExecutionProgressMap,
): ExecutionStep | undefined {
  const passedBoundaries = new Set(
    steps
      .filter((step) => progress[step.phaseBoundaryId]?.status === "passed")
      .map((step) => step.phaseId),
  );

  return steps.find((step) => {
    if (passedBoundaries.has(step.phaseId)) return false;
    return progress[step.id]?.status !== "passed";
  });
}
