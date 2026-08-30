import type { Course, CourseResourceDefinition, CourseStatus, ProgressEntry } from "@/lib/types";

const LEGACY_STATUS_LABELS: Record<CourseStatus, string> = {
  not_started: "未开始",
  understood: "已理解",
  practiced: "已实践",
};

interface CourseCardProps {
  course: Course;
  resource: CourseResourceDefinition;
  legacyProgress?: ProgressEntry;
  index: number;
  isCurrentResource: boolean;
}

export function CourseCard({
  course,
  resource,
  legacyProgress,
  index,
  isCurrentResource,
}: CourseCardProps) {
  return (
    <details
      className={`course-card ${isCurrentResource ? "current-resource" : ""}`}
      id={`course-${resource.courseKey}`}
    >
      <summary className="course-summary">
        <span className="course-index">{String(index).padStart(2, "0")}</span>
        <span className={`priority priority-${resource.priority.toLowerCase()}`}>
          {resource.priority}
        </span>
        <span className="course-title">{course.title}</span>
        <span className="course-date">{course.date}</span>
      </summary>

      <div className="course-body">
        <div>
          <div className="resource-extract">
            <h4>从这篇课拿走什么</h4>
            <p>{resource.extract}</p>
          </div>
          <div className="dont-overinvest">
            <h4>不要过度投入</h4>
            <p>{resource.dontOverinvest}</p>
          </div>
          <ul className="section-list">
            {course.sections.slice(0, 6).map((section) => <li key={section}>{section}</li>)}
          </ul>
          <div className="source-path">来源：{course.sourcePath}</div>
        </div>
        <aside className="legacy-record">
          <h4>旧版课程记录</h4>
          {legacyProgress ? (
            <>
              <div className={`status-pill status-${legacyProgress.status}`}>
                {LEGACY_STATUS_LABELS[legacyProgress.status]}
              </div>
              {legacyProgress.notes && <p><strong>笔记：</strong>{legacyProgress.notes}</p>}
              {legacyProgress.evidence && <p><strong>旧证据：</strong>{legacyProgress.evidence}</p>}
              <small>此记录仅供查阅，不决定学习路径推进。</small>
            </>
          ) : (
            <p>没有旧版记录。课程阅读状态不决定学习路径推进。</p>
          )}
        </aside>
      </div>
    </details>
  );
}
