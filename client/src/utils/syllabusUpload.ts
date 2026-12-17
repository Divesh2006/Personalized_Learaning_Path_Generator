import type { ParsedSyllabus, SkillLevel } from "../types/learningPath.ts";

export const MAX_SYLLABUS_FILE_BYTES = 5 * 1024 * 1024;
export const SYLLABUS_ACCEPT_ATTRIBUTE = ".pdf,.docx,.txt,.md";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".md"]);

/** Validates a selected or dropped syllabus file before sending it to the server. */
export function validateSyllabusFile(file: File): string | null {
  const name = file.name.trim().toLowerCase();
  const dotIdx = name.lastIndexOf(".");
  const ext = dotIdx >= 0 ? name.slice(dotIdx) : "";

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return "Unsupported file type. Upload a .pdf, .docx, .txt, or .md syllabus.";
  }
  if (file.size <= 0) {
    return "Selected file is empty.";
  }
  if (file.size > MAX_SYLLABUS_FILE_BYTES) {
    return "Syllabus file exceeds the 5MB limit.";
  }
  return null;
}

/** Derives bounded Topic, Goal, and optional SkillLevel defaults from a parsed syllabus. */
export function deriveFormValuesFromSyllabus(parsed: ParsedSyllabus): {
  topic: string;
  goal: string;
  level?: SkillLevel;
} {
  const topic = parsed.courseTitle.trim().slice(0, 100);

  const unitTitles = parsed.units
    .slice(0, 4)
    .map((u) => u.title.trim())
    .filter(Boolean);
  const examTitles = (parsed.exams ?? [])
    .slice(0, 2)
    .map((e) => e.title.trim())
    .filter(Boolean);

  const parts: string[] = [];
  if (unitTitles.length > 0) {
    const suffix =
      parsed.units.length > unitTitles.length
        ? ` (+${parsed.units.length - unitTitles.length} more)`
        : "";
    parts.push(`Master ${unitTitles.join(", ")}${suffix}`);
  }
  if (examTitles.length > 0) {
    parts.push(`prepare for ${examTitles.join(" & ")}`);
  }

  const rawGoal =
    parts.length > 0
      ? `${parts.join(" and ")}.`
      : `Complete all ${parsed.units.length} syllabus units for ${topic}.`;

  const goal =
    rawGoal.length <= 200 ? rawGoal : `${rawGoal.slice(0, 197).trimEnd()}...`;

  return {
    topic,
    goal,
    ...(parsed.level ? { level: parsed.level } : {}),
  };
}

/** Keeps serialized syllabusContext well within the server's 16kb JSON body limit. */
export function compactSyllabusForGenerate(
  parsed: ParsedSyllabus
): ParsedSyllabus {
  const base: ParsedSyllabus = {
    ...parsed,
    units: parsed.units.map((u) => ({ ...u, topics: [...u.topics] })),
    ...(parsed.exams ? { exams: parsed.exams.map((e) => ({ ...e })) } : {}),
    warnings: [],
  };

  if (JSON.stringify(base).length <= 12_000) {
    return base;
  }

  return {
    ...base,
    units: base.units.slice(0, 16).map((u) => ({
      ...u,
      topics: u.topics.slice(0, 5),
    })),
    ...(base.exams ? { exams: base.exams.slice(0, 6) } : {}),
  };
}
