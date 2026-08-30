export type CourseStatus = "not_started" | "understood" | "practiced";

export interface Course {
  id: string;
  filename: string;
  title: string;
  date: string;
  sections: string[];
  suggestedAction: string;
  sourcePath: string;
}

export interface ProgressEntry {
  status: CourseStatus;
  evidence: string;
  notes: string;
  updatedAt: string;
}

export type ProgressMap = Record<string, ProgressEntry>;

export type CoursePriority = "CORE" | "SKIM" | "OPTIONAL";

export interface CourseResourceDefinition {
  index: number;
  courseKey: string;
  identity: string;
  priority: CoursePriority;
  extract: string;
  dontOverinvest: string;
}

export interface CapabilityPhase {
  id: string;
  number: number;
  title: string;
  goal: string;
  courses: string;
  courseKeys: string[];
  practiceId: string;
  completionCriteria: string;
}

export interface PracticeDefinition {
  id: string;
  title: string;
  task: string;
  learnerMustDecide: string;
  aiCanHelp: string;
  verification: string;
  evidence: string;
  failureChallenge?: string;
  prerequisite?: string;
}

export interface SessionDefinition {
  id: string;
  number: number;
  title: string;
  learn: string;
  extract?: string;
  practice: string;
  learnerMustDecide: string;
  verify: string;
  completion: string;
}

export interface LearningPath {
  courses: CourseResourceDefinition[];
  phases: CapabilityPhase[];
  practices: PracticeDefinition[];
  sessions: SessionDefinition[];
  earlyExitRule: string;
  finalChallengeCriteria: string;
}

export type ExecutionStatus = "not_started" | "in_progress" | "needs_practice" | "passed";

export interface ExecutionProgressEntry {
  status: ExecutionStatus;
  evidence: string;
  learnerNote: string;
  capabilityGap: string;
  remediation: string;
  updatedAt: string;
}

export type ExecutionProgressMap = Record<string, ExecutionProgressEntry>;

export interface ExecutionStep {
  id: string;
  kind: "session" | "practice";
  label: string;
  title: string;
  phaseId: string;
  phaseTitle: string;
  phaseGoal: string;
  phaseBoundaryId: string;
  courseKeys: string[];
  learn?: string;
  extract?: string;
  task: string;
  learnerMustDecide: string;
  aiCanHelp: string;
  verification: string;
  completionCriteria: string;
  phaseCompletionCriteria: string;
  evidenceGuidance: string;
  failureChallenge?: string;
  prerequisite?: string;
}
