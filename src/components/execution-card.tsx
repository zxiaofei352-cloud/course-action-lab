"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import type {
  CoursePriority,
  ExecutionProgressEntry,
  ExecutionStatus,
  ExecutionStep,
} from "@/lib/types";

const STATUS_LABELS: Record<ExecutionStatus, string> = {
  not_started: "未开始",
  in_progress: "进行中",
  needs_practice: "需要针对性练习",
  passed: "完成，可以继续",
};

interface StepResource {
  courseKey: string;
  title: string;
  priority: CoursePriority;
}

interface ExecutionCardProps {
  step: ExecutionStep;
  progress?: ExecutionProgressEntry;
  resources: StepResource[];
  earlyExitRule: string;
}

function evidencePlaceholder(step: ExecutionStep): string {
  if (step.id === "p3") {
    return "验收标准 1 → 证据：\n验收标准 2 → 证据：\n外部反馈：\n我的决定：\n最终判断：";
  }
  if (step.id === "p4") {
    return "发现了什么：\n根因：\n失败类别：\n修正：\n再次验证：";
  }
  return `证据要求：${step.evidenceGuidance}\n\n证据路径、链接或判断记录：`;
}

export function ExecutionCard({ step, progress, resources, earlyExitRule }: ExecutionCardProps) {
  const router = useRouter();
  const [status, setStatus] = useState<ExecutionStatus>(progress?.status ?? "not_started");
  const [evidence, setEvidence] = useState(progress?.evidence ?? "");
  const [learnerNote, setLearnerNote] = useState(progress?.learnerNote ?? "");
  const [capabilityGap, setCapabilityGap] = useState(progress?.capabilityGap ?? "");
  const [remediation, setRemediation] = useState(progress?.remediation ?? "");
  const [useEarlyExit, setUseEarlyExit] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);
  const canTargetPhaseBoundary = step.phaseBoundaryId !== step.id;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    if (status === "passed" && !evidence.trim()) {
      setMessage("请填写证据，再标记为“完成，可以继续”。");
      setIsError(true);
      return;
    }
    if (status === "needs_practice" && (!capabilityGap.trim() || !remediation.trim())) {
      setMessage("请写清能力缺口和最小补练动作。");
      setIsError(true);
      return;
    }
    if (useEarlyExit && status !== "passed") {
      setMessage("Early Exit 只能在提交完成证据时使用。");
      setIsError(true);
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/execution-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stepId: useEarlyExit ? step.phaseBoundaryId : step.id,
          status,
          evidence,
          learnerNote,
          capabilityGap,
          remediation,
        }),
      });
      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error ?? "保存失败。");
      setMessage("已保存");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存失败。");
      setIsError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="execution-card">
      <div className="execution-main">
        <div className="step-kicker">{step.label} · {step.phaseTitle}</div>
        <h3>{step.title}</h3>

        {progress?.status === "needs_practice" && (
          <div className="remediation-banner">
            <strong>先补这个具体缺口</strong>
            <p>{progress.capabilityGap}</p>
            <strong>最小补练动作</strong>
            <p>{progress.remediation}</p>
          </div>
        )}

        {step.prerequisite && (
          <div className="prerequisite-box">
            <strong>开始前提</strong>
            <p>{step.prerequisite}</p>
          </div>
        )}

        <section className="step-question">
          <span>现在做什么</span>
          <p>{step.task}</p>
        </section>
        <section className="step-question why-question">
          <span>为什么做</span>
          <p>{step.phaseGoal}</p>
        </section>
        <section className="step-question done-question">
          <span>怎样算完成</span>
          <p>{step.completionCriteria}</p>
        </section>

        <div className="decision-guardrail">
          <strong>必须由你判断</strong>
          <p>{step.learnerMustDecide}</p>
        </div>

        <details className="supporting-context">
          <summary>查看学习资源与辅助信息</summary>
          <div className="support-grid">
            <div>
              <h4>本步资源</h4>
              {resources.length > 0 ? (
                <ul>
                  {resources.map((resource) => (
                    <li key={resource.courseKey}>
                      <a href={`#course-${resource.courseKey}`}>{resource.title}</a>
                      <span className={`priority priority-${resource.priority.toLowerCase()}`}>
                        {resource.priority}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : <p>本步没有新增课程资源。</p>}
              {step.learn && <p className="context-copy">{step.learn}</p>}
            </div>
            {step.extract && (
              <div>
                <h4>需要提取</h4>
                <p>{step.extract}</p>
              </div>
            )}
            <div>
              <h4>AI 可以帮助</h4>
              <p>{step.aiCanHelp}</p>
            </div>
            <div>
              <h4>验证方式</h4>
              <p>{step.verification}</p>
            </div>
            <div>
              <h4>证据要求</h4>
              <p>{step.evidenceGuidance}</p>
            </div>
            {step.failureChallenge && (
              <div>
                <h4>失败与挑战</h4>
                <p>{step.failureChallenge}</p>
              </div>
            )}
          </div>
        </details>
      </div>

      <form className="execution-form" onSubmit={submit}>
        <h4>记录本步判断</h4>
        <div className="field">
          <label htmlFor={`${step.id}-status`}>当前状态</label>
          <select
            id={`${step.id}-status`}
            value={status}
            onChange={(event) => {
              const nextStatus = event.target.value as ExecutionStatus;
              setStatus(nextStatus);
              if (nextStatus !== "passed") setUseEarlyExit(false);
            }}
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${step.id}-note`}>我的判断与记录</label>
          <textarea
            id={`${step.id}-note`}
            value={learnerNote}
            onChange={(event) => setLearnerNote(event.target.value)}
            placeholder="我做了什么、如何判断、还有什么不确定……"
          />
        </div>

        {status === "needs_practice" && (
          <div className="targeted-fields">
            <div className="field">
              <label htmlFor={`${step.id}-gap`}>识别出的能力缺口</label>
              <textarea
                id={`${step.id}-gap`}
                value={capabilityGap}
                onChange={(event) => setCapabilityGap(event.target.value)}
                placeholder="具体是哪项判断或动作没有达到标准？"
              />
            </div>
            <div className="field">
              <label htmlFor={`${step.id}-remediation`}>下一次最小补练</label>
              <textarea
                id={`${step.id}-remediation`}
                value={remediation}
                onChange={(event) => setRemediation(event.target.value)}
                placeholder="只补哪一个子能力？不要重做整个 Practice。"
              />
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor={`${step.id}-evidence`}>证据（完成时必填）</label>
          <textarea
            className="evidence-field"
            id={`${step.id}-evidence`}
            value={evidence}
            onChange={(event) => setEvidence(event.target.value)}
            placeholder={evidencePlaceholder(step)}
          />
        </div>

        <details className="early-exit-box">
          <summary>我已经具备这项能力，可以 Early Exit 吗？</summary>
          <p>{earlyExitRule}</p>
          <p><strong>本阶段完成标准：</strong>{step.phaseCompletionCriteria}</p>
          {canTargetPhaseBoundary && (
            <label className="early-exit-choice">
              <input
                type="checkbox"
                checked={useEarlyExit}
                disabled={status !== "passed"}
                onChange={(event) => setUseEarlyExit(event.target.checked)}
              />
              用这份证据完成 {step.phaseTitle}，跳过本阶段剩余步骤
            </label>
          )}
          <small>是否满足标准由你判断，应用不会自动评分。</small>
        </details>

        <div className="form-actions">
          <button className="save-button" disabled={saving} type="submit">
            {saving ? "保存中…" : "保存本步记录"}
          </button>
          {message && <span className={`form-message ${isError ? "error" : ""}`}>{message}</span>}
        </div>
      </form>
    </article>
  );
}
