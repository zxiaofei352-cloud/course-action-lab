import { CourseCard } from "@/components/course-card";
import { ExecutionCard } from "@/components/execution-card";
import { getCourseArchiveDir, readCourses } from "@/lib/courses";
import { buildExecutionSteps, getCurrentExecutionStep } from "@/lib/execution";
import { readExecutionProgress } from "@/lib/execution-progress-store";
import { getLearningPathPath, readLearningPath } from "@/lib/learning-path";
import { readProgress } from "@/lib/progress-store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const archiveDir = getCourseArchiveDir();
  const learningPathFile = getLearningPathPath(archiveDir);
  const [courses, learningPath, executionProgress, legacyProgress] = await Promise.all([
    readCourses(archiveDir),
    readLearningPath(learningPathFile),
    readExecutionProgress(),
    readProgress(),
  ]);

  const resourcesByKey = new Map(
    learningPath.courses.map((resource) => [resource.courseKey, resource]),
  );
  const coursesWithResources = courses.map((course) => {
    const courseKey = course.date.slice(5);
    const resource = resourcesByKey.get(courseKey);
    if (!resource) {
      throw new Error(`Learning Path resource error: no Course Value Map entry for ${course.filename}`);
    }
    return { course, resource };
  });
  if (coursesWithResources.length !== learningPath.courses.length) {
    throw new Error(
      `Learning Path resource error: expected ${learningPath.courses.length} course files, found ${coursesWithResources.length}`,
    );
  }

  const steps = buildExecutionSteps(learningPath);
  const currentStep = getCurrentExecutionStep(steps, executionProgress);
  const currentCourseKeys = new Set(currentStep?.courseKeys ?? []);
  const currentResources = currentStep
    ? currentStep.courseKeys.map((courseKey) => {
        const match = coursesWithResources.find((item) => item.resource.courseKey === courseKey);
        if (!match) throw new Error(`Learning Path resource error: current step references missing ${courseKey}`);
        return {
          courseKey,
          title: match.course.title,
          priority: match.resource.priority,
        };
      })
    : [];

  return (
    <main>
      <section className="hero shell">
        <div className="eyebrow">COURSE ACTION LAB · V0.2</div>
        <div className="hero-grid">
          <div>
            <h1>现在只做<br />这一件事。</h1>
            <p className="lede">
              学习路径决定学习系统；这里负责把当前行动、完成标准和证据放到眼前。
              课程是资源，最终判断由你完成。
            </p>
          </div>
          <div className="phase-marker">
            <span>{currentStep ? currentStep.phaseId.replace("phase-", "PHASE ") : "PATH"}</span>
            <strong>{currentStep ? currentStep.label : "已完成"}</strong>
            <p>{currentStep ? currentStep.phaseTitle : "五个阶段的可观察标准均已完成"}</p>
          </div>
        </div>
      </section>

      <section className="shell next-section">
        <div className="section-heading">
          <span>01</span>
          <div>
            <h2>{currentStep ? "当前学习步骤" : "学习路径已完成"}</h2>
            <p>完成一个步骤只表示可以继续，不自动等于能力已经完全掌握。</p>
          </div>
        </div>

        {currentStep ? (
          <ExecutionCard
            step={currentStep}
            progress={executionProgress[currentStep.id]}
            resources={currentResources}
            earlyExitRule={learningPath.earlyExitRule}
          />
        ) : (
          <article className="path-complete-card">
            <span>FINAL INTEGRATED CHALLENGE</span>
            <h3>路径中的执行步骤已经完成</h3>
            <p>
              最终判断仍以学习路径 G 节的四个问题为准，而不是课程数量、时间或百分比。
            </p>
          </article>
        )}
      </section>

      <section className="shell courses-section">
        <div className="section-heading">
          <span>02</span>
          <div>
            <h2>课程资源目录</h2>
            <p>优先级表示投入多少注意力，不是完成门槛；OPTIONAL 永远不会阻塞推进。</p>
          </div>
        </div>

        <div className="priority-legend" aria-label="课程资源优先级说明">
          <span><b className="priority priority-core">CORE</b> 精读并提取</span>
          <span><b className="priority priority-skim">SKIM</b> 只读指定部分</span>
          <span><b className="priority priority-optional">OPTIONAL</b> 按需参考</span>
        </div>

        {coursesWithResources.length > 0 ? (
          <div className="course-list">
            {coursesWithResources
              .sort((a, b) => {
                const aCurrent = currentCourseKeys.has(a.resource.courseKey) ? 0 : 1;
                const bCurrent = currentCourseKeys.has(b.resource.courseKey) ? 0 : 1;
                return aCurrent - bCurrent || a.resource.index - b.resource.index;
              })
              .map(({ course, resource }, index) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  resource={resource}
                  legacyProgress={legacyProgress[course.id]}
                  index={index + 1}
                  isCurrentResource={currentCourseKeys.has(resource.courseKey)}
                />
              ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>还没有读取到课程</h3>
            <p>请确认环境变量 COURSE_ARCHIVE_DIR 指向课程 Markdown 所在目录。</p>
            <code>{archiveDir}</code>
          </div>
        )}
      </section>

      <footer className="shell footer">
        <span>课程源目录（只读）</span>
        <code>{archiveDir}</code>
        <span>学习路径（只读）</span>
        <code>{learningPathFile}</code>
      </footer>
    </main>
  );
}
