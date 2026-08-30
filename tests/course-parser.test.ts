import assert from "node:assert/strict";
import test from "node:test";
import { isMainCourseMarkdown, parseCourseMarkdown } from "../src/lib/course-parser.ts";

test("parses Chinese title, date, sections and matching action", () => {
  const markdown = "# 2026.08.20.JTBD\n\n## JTBD 是什么\n\n内容\n\n## 练习\n";
  const course = parseCourseMarkdown(
    "2026-08-20-JTBD.md",
    "/archive/2026-08-20-JTBD.md",
    markdown,
  );

  assert.equal(course.title, "JTBD");
  assert.equal(course.date, "2026-08-20");
  assert.deepEqual(course.sections, ["JTBD 是什么", "练习"]);
  assert.match(course.suggestedAction, /5 条 JTBD/);
});

test("matches a custom action when the H1 title uses dots as separators", () => {
  const course = parseCourseMarkdown(
    "2026-07-25-Claude-Code.md",
    "/archive/2026-07-25-Claude-Code.md",
    "# 2026.07.25.Claude.Code.是个大模型调度器\n",
  );

  assert.match(course.suggestedAction, /Claude Code 官方目录文档/);
});

test("filters AppleDouble and nested asset paths", () => {
  assert.equal(isMainCourseMarkdown("2026-08-20-JTBD.md"), true);
  assert.equal(isMainCourseMarkdown("._2026-08-20-JTBD.md"), false);
  assert.equal(isMainCourseMarkdown("_assets/example.md"), false);
  assert.equal(isMainCourseMarkdown("课程评估与学习路径-2026-08-28.md"), false);
  assert.equal(isMainCourseMarkdown("notes.txt"), false);
});
