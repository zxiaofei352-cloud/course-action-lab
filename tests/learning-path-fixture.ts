export function makeLearningPathMarkdown(): string {
  const courseRows = Array.from({ length: 25 }, (_, index) => {
    const number = index + 1;
    const courseKey = `01-${String(number).padStart(2, "0")}`;
    const priority = number === 1 ? "CORE" : number === 2 ? "SKIM" : "OPTIONAL";
    return `| ${number} | ${courseKey} Course ${number} | ${priority} | Extract ${number} | Skip ${number} |`;
  }).join("\n");

  const phases = Array.from({ length: 5 }, (_, index) => {
    const number = index + 1;
    return `### Phase ${number} — Phase ${number} title
- **Goal**：Phase ${number} goal
- **Courses**：01-0${number}（${number === 1 ? "CORE" : "SKIM"}）
- **Practice**：P${number} practice
- **Verification**：See P${number}
- **Completion Criteria**：Phase ${number} completion criteria`;
  }).join("\n\n");

  const practices = Array.from({ length: 5 }, (_, index) => {
    const number = index + 1;
    const prerequisite = number === 4
      ? "- **执行前提**：Seeded-defect repository must be prepared externally; it has not been generated.\n"
      : "";
    const failure = number < 5 ? `- **Failure / Challenge**：P${number} challenge\n` : "";
    return `### P${number} — Practice ${number}
${prerequisite}- **Task**：P${number} task
- **Learner Must Decide**：P${number} learner decision
- **AI Can Help**：P${number} AI help
- **Verification**：P${number} verification
${failure}- **Evidence**：P${number} evidence`;
  }).join("\n\n");

  const sessions = Array.from({ length: 3 }, (_, index) => {
    const number = index + 1;
    return `### Session ${number}：Session ${number} title
- **Learn**：01-0${number} learning
- **Extract**：Session ${number} extract
- **Practice**：Session ${number} practice
- **Learner Must Decide**：Session ${number} learner decision
- **Verify**：Session ${number} verification
- **Completion**：Session ${number} completion`;
  }).join("\n\n");

  return `# Fixture Learning Path

## C. Course Value Map（全部 25 篇）

| # | Course | Priority | Extract | Don't Overinvest |
| --- | --- | --- | --- | --- |
${courseRows}

## D. Capability Roadmap

${phases}

## E. Practice Portfolio

${practices}

## F. Adaptive Rules

| Situation | Rule |
| --- | --- |
| **Early Exit** | Prove the phase criteria on a new task and advance. |

## G. Final Integrated Challenge

1. **Can I do it?** —— Complete a real task.
2. **Can I verify it?** —— Map criteria to evidence.
3. **Can I fix it?** —— Diagnose and verify again.
4. **Can I transfer it?** —— Do it elsewhere.

## H. Start Here — First 3 Sessions

${sessions}

## Self-Review
`;
}
