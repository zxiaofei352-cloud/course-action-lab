import fs from "node:fs/promises";
import path from "node:path";
import type {
  CapabilityPhase,
  CoursePriority,
  CourseResourceDefinition,
  LearningPath,
  PracticeDefinition,
  SessionDefinition,
} from "./types";

const LEARNING_PATH_FILENAME = "AI工程学习路径-2026-08-29.md";
const COURSE_PRIORITIES = new Set<CoursePriority>(["CORE", "SKIM", "OPTIONAL"]);

function fail(message: string): never {
  throw new Error(`Learning Path parse error: ${message}`);
}

function cleanInlineMarkdown(value: string): string {
  return value
    .replaceAll("**", "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function requiredSection(markdown: string, heading: RegExp, name: string): string {
  const match = heading.exec(markdown);
  if (!match || match.index === undefined) fail(`missing ${name} section`);

  const contentStart = match.index + match[0].length;
  const nextHeading = markdown.slice(contentStart).search(/^##\s+/m);
  return markdown.slice(
    contentStart,
    nextHeading === -1 ? markdown.length : contentStart + nextHeading,
  );
}

function splitByHeadings(
  section: string,
  heading: RegExp,
): Array<{ match: RegExpExecArray; body: string }> {
  const matches = [...section.matchAll(heading)];
  return matches.map((match, index) => {
    const start = (match.index ?? 0) + match[0].length;
    const end = matches[index + 1]?.index ?? section.length;
    return { match, body: section.slice(start, end) };
  });
}

function field(body: string, label: string, owner: string, required = true): string | undefined {
  const pattern = new RegExp(`^- \\*\\*${escapeRegExp(label)}\\*\\*[：:]\\s*(.+)$`, "m");
  const value = body.match(pattern)?.[1];
  if (!value && required) fail(`${owner} is missing ${label}`);
  return value ? cleanInlineMarkdown(value) : undefined;
}

function courseKeys(value: string): string[] {
  return [...new Set(value.match(/\b(?:0[1-9]|1[0-2])-\d{2}\b/g) ?? [])];
}

function parseCourseValueMap(markdown: string): CourseResourceDefinition[] {
  const section = requiredSection(markdown, /^## C\. Course Value Map.*$/m, "Course Value Map");
  const courses = section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\|\s*\d+\s*\|/.test(line))
    .map((line) => {
      const cells = line.split("|").slice(1, -1).map((cell) => cleanInlineMarkdown(cell));
      if (cells.length !== 5) fail(`invalid Course Value Map row: ${line}`);

      const index = Number(cells[0]);
      const identity = cells[1];
      const priority = cells[2] as CoursePriority;
      const courseKey = identity.match(/^(\d{2}-\d{2})\b/)?.[1];
      if (!Number.isInteger(index) || !courseKey || !COURSE_PRIORITIES.has(priority)) {
        fail(`invalid Course Value Map row: ${line}`);
      }

      return {
        index,
        courseKey,
        identity,
        priority,
        extract: cells[3],
        dontOverinvest: cells[4],
      };
    });

  if (courses.length !== 25) fail(`Course Value Map expected 25 courses, found ${courses.length}`);
  if (new Set(courses.map((course) => course.courseKey)).size !== courses.length) {
    fail("Course Value Map contains duplicate course identities");
  }
  return courses;
}

function parsePhases(markdown: string): CapabilityPhase[] {
  const section = requiredSection(markdown, /^## D\. Capability Roadmap$/m, "Capability Roadmap");
  const entries = splitByHeadings(section, /^### Phase (\d+) — (.+)$/gm);
  const phases = entries.map(({ match, body }) => {
    const number = Number(match[1]);
    const owner = `Phase ${number}`;
    const courses = field(body, "Courses", owner) as string;
    const practiceText = field(body, "Practice", owner) as string;
    const practiceId = practiceText.match(/\b(P[1-5])\b/)?.[1]?.toLowerCase();
    if (!practiceId) fail(`${owner} has an invalid Practice reference`);

    return {
      id: `phase-${number}`,
      number,
      title: cleanInlineMarkdown(match[2]),
      goal: field(body, "Goal", owner) as string,
      courses,
      courseKeys: courseKeys(courses),
      practiceId,
      completionCriteria: field(body, "Completion Criteria", owner) as string,
    };
  });

  if (phases.length !== 5) fail(`Capability Roadmap expected 5 phases, found ${phases.length}`);
  phases.forEach((phase, index) => {
    if (phase.number !== index + 1) fail(`expected Phase ${index + 1}, found Phase ${phase.number}`);
  });
  return phases;
}

function parsePractices(markdown: string): PracticeDefinition[] {
  const section = requiredSection(markdown, /^## E\. Practice Portfolio$/m, "Practice Portfolio");
  const entries = splitByHeadings(section, /^### (P[1-5]) — (.+)$/gm);
  const practices = entries.map(({ match, body }) => {
    const id = match[1].toLowerCase();
    const owner = match[1];
    return {
      id,
      title: cleanInlineMarkdown(match[2]),
      task: field(body, "Task", owner) as string,
      learnerMustDecide: field(body, "Learner Must Decide", owner) as string,
      aiCanHelp: field(body, "AI Can Help", owner) as string,
      verification: field(body, "Verification", owner) as string,
      evidence: field(body, "Evidence", owner) as string,
      failureChallenge: field(body, "Failure / Challenge", owner, false),
      prerequisite: field(body, "执行前提", owner, false),
    };
  });

  if (practices.length !== 5) fail(`Practice Portfolio expected 5 practices, found ${practices.length}`);
  practices.forEach((practice, index) => {
    if (practice.id !== `p${index + 1}`) fail(`expected P${index + 1}, found ${practice.id.toUpperCase()}`);
  });
  if (!practices[3]?.prerequisite) fail("P4 is missing 执行前提");
  return practices;
}

function parseSessions(markdown: string): SessionDefinition[] {
  const section = requiredSection(markdown, /^## H\. Start Here — First 3 Sessions$/m, "Start Here");
  const entries = splitByHeadings(section, /^### Session (\d+)[：:]\s*(.+)$/gm);
  const sessions = entries.map(({ match, body }) => {
    const number = Number(match[1]);
    const owner = `Session ${number}`;
    return {
      id: `session-${number}`,
      number,
      title: cleanInlineMarkdown(match[2]),
      learn: field(body, "Learn", owner) as string,
      extract: field(body, "Extract", owner, false),
      practice: field(body, "Practice", owner) as string,
      learnerMustDecide: field(body, "Learner Must Decide", owner) as string,
      verify: field(body, "Verify", owner) as string,
      completion: field(body, "Completion", owner) as string,
    };
  });

  if (sessions.length !== 3) fail(`Start Here expected 3 sessions, found ${sessions.length}`);
  sessions.forEach((session, index) => {
    if (session.number !== index + 1) fail(`expected Session ${index + 1}, found Session ${session.number}`);
  });
  return sessions;
}

function parseEarlyExitRule(markdown: string): string {
  const section = requiredSection(markdown, /^## F\. Adaptive Rules$/m, "Adaptive Rules");
  const row = section.split("\n").find((line) => /^\|\s*\*\*Early Exit\*\*/.test(line.trim()));
  if (!row) fail("Adaptive Rules is missing Early Exit");
  const cells = row.split("|").slice(1, -1).map((cell) => cleanInlineMarkdown(cell));
  if (!cells[1]) fail("Early Exit rule is empty");
  return cells[1];
}

function parseFinalChallengeCriteria(markdown: string): string {
  const section = requiredSection(
    markdown,
    /^## G\. Final Integrated Challenge$/m,
    "Final Integrated Challenge",
  );
  const questions = section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\d+\.\s+/.test(line))
    .map((line) => cleanInlineMarkdown(line));
  if (questions.length !== 4) {
    fail(`Final Integrated Challenge expected 4 criteria, found ${questions.length}`);
  }
  return questions.join("\n");
}

export function parseLearningPathMarkdown(markdown: string): LearningPath {
  return {
    courses: parseCourseValueMap(markdown),
    phases: parsePhases(markdown),
    practices: parsePractices(markdown),
    sessions: parseSessions(markdown),
    earlyExitRule: parseEarlyExitRule(markdown),
    finalChallengeCriteria: parseFinalChallengeCriteria(markdown),
  };
}

export function getLearningPathPath(courseArchiveDir: string): string {
  return process.env.LEARNING_PATH_FILE ?? path.join(courseArchiveDir, LEARNING_PATH_FILENAME);
}

export async function readLearningPath(filePath: string): Promise<LearningPath> {
  const markdown = await fs.readFile(filePath, "utf8");
  return parseLearningPathMarkdown(markdown);
}
