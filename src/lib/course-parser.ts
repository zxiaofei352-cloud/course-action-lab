import path from "node:path";
import type { Course } from "./types.ts";

const ACTIONS: Array<[string, string]> = [
  ["品味如何影响生活质量", "选择一个你每天使用的产品，对比三个同类方案，写下你能分辨出的五个质量差异。"],
  ["AI时代最值得打磨的能力", "选一个想长期完成的作品，建立 Git 仓库，并写下它为什么值得持续一年。"],
  ["命令行才是真正的AI入口", "在终端完成进入目录、列出文件、搜索文本、创建目录和查看 Git 状态，并保存命令记录。"],
  ["新时代的学习任务变迁", "选择一个陌生概念，分别研究 What、Why、When 和常见失败模式，形成一页学习地图。"],
  ["请你重视新版AI课程", "把一项日常资料改为纯文本保存，并用命令行完成一次搜索或批量处理。"],
  ["刘备不能只有诸葛亮", "让一个模型提出方案，再让另一个模型只做反驳；记录最终由你作出的判断。"],
  ["探索新领域的元概念", "为一个陌生领域整理 10 个元概念，并说明每个概念扩大了哪些搜索方向。"],
  ["计算机操作的主要文件类型", "创建一个 Markdown 文件，包含标题、列表、链接、代码块和图片引用，并用 Git 提交。"],
  ["必须做真东西", "列出生活中 10 个反复出现的麻烦，选出一个你本人每周都会遇到的问题。"],
  ["AI时代的教程生成工具", "分别为命令行、Claude Code 和 Git 生成学习地图；每份只保留你能复述的核心概念。"],
  ["Claude Code 是个大模型调度器", "阅读 Claude Code 官方目录文档，检查自己的配置，并创建一个只读的代码审查子代理。"],
  ["创建你的第一个硅基士兵", "创建一个职责单一、工具权限最小的 Agent，用三个真实输入测试并修订它。"],
  ["自然语言自动化", "找出一个已经重复三次的流程，把它写成 Skill，并记录输入、步骤、输出和失败条件。"],
  ["大本营越干净越好", "审查用户级和项目级 AI 配置，删除一条不再必要的规则，并记录删除理由。"],
  ["生产真实的产品和服务", "为一个自己的真实需求写下用户情境、现状、期望变化和最小可交付结果。"],
  ["一上来就要做真的工程", "为一个小功能先写失败测试，再实现到测试通过，并保存对应 Git commit。"],
  ["钥匙一定不在锁头上", "面对一个卡住的问题，提出三个不同框架下的问题，而不是继续追问同一个解决方案。"],
  ["探索未知的认知工具", "用两个不同类比解释 Git，再分别列出每个类比至少三个失效边界。"],
  ["系统化的试错工具和行动", "选择一个功能，研究优秀项目的测试，列出边缘情况矩阵，再补一项自己的测试。"],
  ["你到底以什么为导向", "把一个一次性任务改写成可重复系统：明确输入、流程、输出、维护者和失败处理。"],
  ["git真用起来", "在练习仓库创建分支和 worktree，分别完成两项互不冲突的修改，再合并其中一项。"],
  ["提高自身的表达清晰度", "把一个模糊产品想法改写为 What、Why、非目标、验收标准和专业术语表。"],
  ["JTBD", "为你想做的产品写 5 条 JTBD；每条必须包含情境、行动动机和期望进步。"],
  ["ARD", "为当前项目写第一份 ADR：记录背景、备选方案、决定、理由和后果。"],
  ["e2e", "为产品最重要的用户旅程写一条端到端验收：从输入开始，到用户看见结果结束。"],
];

function normalizeTitleForMatching(title: string): string {
  return title.replaceAll(".", " ").replace(/\s+/g, " ").trim();
}

export function parseCourseMarkdown(filename: string, sourcePath: string, markdown: string): Course {
  const id = filename.replace(/\.md$/i, "");
  const h1 = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const titleFromFilename = normalizeTitleForMatching(id.replace(/^\d{4}-\d{2}-\d{2}-?/, ""));
  const title = (h1 ?? titleFromFilename).replace(/^\d{4}[.-]\d{2}[.-]\d{2}[.\s-]*/, "").trim();
  const date = filename.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] ?? "日期未知";
  const sections = [...markdown.matchAll(/^##\s+(.+)$/gm)].map((match) => match[1].trim());
  const normalizedTitle = normalizeTitleForMatching(title);
  const suggestedAction = ACTIONS.find(([needle]) => normalizedTitle.includes(normalizeTitleForMatching(needle)))?.[1]
    ?? `用自己的话解释“${sections[0] ?? title}”，完成一个可以被别人检查的实例，并附上证据。`;

  return { id, filename, title, date, sections, suggestedAction, sourcePath };
}

export function isMainCourseMarkdown(filename: string): boolean {
  return /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(filename)
    && !filename.startsWith("._")
    && path.basename(filename) === filename;
}
