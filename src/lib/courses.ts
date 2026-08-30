import fs from "node:fs/promises";
import path from "node:path";
import { isMainCourseMarkdown, parseCourseMarkdown } from "./course-parser";
import type { Course } from "./types";

const DEFAULT_COURSE_ARCHIVE_DIR =
  "/Volumes/Extreme SSD/CourseArchive/富足人生践行/笑来分享合集/2026";

export function getCourseArchiveDir(): string {
  return process.env.COURSE_ARCHIVE_DIR ?? DEFAULT_COURSE_ARCHIVE_DIR;
}

export async function readCourses(directory: string): Promise<Course[]> {
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch {
    return [];
  }

  const courses = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && isMainCourseMarkdown(entry.name))
      .map(async (entry) => {
        const sourcePath = path.join(directory, entry.name);
        const markdown = await fs.readFile(sourcePath, "utf8");
        return parseCourseMarkdown(entry.name, sourcePath, markdown);
      }),
  );

  return courses.sort((a, b) => {
    const aCore = a.date >= "2026-07-16" ? 0 : 1;
    const bCore = b.date >= "2026-07-16" ? 0 : 1;
    return aCore - bCore || a.date.localeCompare(b.date);
  });
}
