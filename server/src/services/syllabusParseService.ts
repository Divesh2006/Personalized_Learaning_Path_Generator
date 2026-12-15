import path from "node:path";
import { createPartFromBase64, GoogleGenAI } from "@google/genai";
import mammoth from "mammoth";
import { extractText as extractPdfTextDefault } from "unpdf";
import {
  SYLLABUS_PARSE_RESPONSE_SCHEMA,
  SYLLABUS_PARSE_SYSTEM_INSTRUCTION,
  buildSyllabusParsePrompt,
  resolveGeminiModel,
} from "../prompts/syllabus.js";
import {
  ParsedSyllabusSchema,
  stripControlChars,
  type ParsedSyllabus,
  type SkillLevel,
  type SyllabusExam,
  type SyllabusUnit,
} from "../schemas/index.js";
import { ValidationError } from "./validators.js";

export const MAX_SYLLABUS_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_SYLLABUS_EXTRACTED_CHARS = 30_000;
export const MIN_PDF_TEXT_FOR_DIRECT_PARSE = 120;
export const SYLLABUS_TEXT_TIMEOUT_MS = 15_000;
export const SYLLABUS_PDF_TIMEOUT_MS = 25_000;

export type AllowedSyllabusFileType = "pdf" | "docx" | "txt" | "md";

const EXTENSION_TO_TYPE: Readonly<Record<string, AllowedSyllabusFileType>> = {
  ".pdf": "pdf",
  ".docx": "docx",
  ".txt": "txt",
  ".md": "md",
};

export class SyllabusUploadValidationError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "SyllabusUploadValidationError";
    this.statusCode = statusCode;
  }
}

export class SyllabusExtractionError extends Error {
  public readonly warnings: string[];

  constructor(message: string, warnings: string[] = []) {
    super(message);
    this.name = "SyllabusExtractionError";
    this.warnings = warnings;
  }
}

export interface UploadedSyllabusFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface SyllabusParseMetadataLog {
  event: "syllabus_parse";
  fileType: AllowedSyllabusFileType | "unknown";
  sizeBytes: number;
  outcome: "success" | "rejected" | "empty";
  usedPdfDocumentFallback: boolean;
  warningsCount: number;
}

export interface SyllabusGeminiCaller {
  (params: {
    model: string;
    systemInstruction: string;
    prompt: string;
    responseSchema: unknown;
    pdfBase64?: string;
    abortSignal: AbortSignal;
  }): Promise<string>;
}

export interface SyllabusParseServiceOptions {
  apiKey?: () => string | undefined;
  timeoutMs?: number;
  pdfTimeoutMs?: number;
  callGemini?: SyllabusGeminiCaller;
  extractPdfText?: (data: Uint8Array) => Promise<string>;
  extractDocxText?: (buffer: Buffer) => Promise<{
    value: string;
    messages: Array<{ type?: string; message: string }>;
  }>;
  logMetadata?: (entry: SyllabusParseMetadataLog) => void;
}

function hasBinarySignature(buffer: Buffer): boolean {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return true;
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    return true;
  }
  // PNG
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return true;
  }
  // GIF
  if (
    buffer.length >= 4 &&
    buffer.subarray(0, 4).toString("ascii") === "GIF8"
  ) {
    return true;
  }
  // ELF
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x7f &&
    buffer[1] === 0x45 &&
    buffer[2] === 0x4c &&
    buffer[3] === 0x46
  ) {
    return true;
  }
  // MZ / PE executable
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) {
    return true;
  }
  return false;
}

function isPlainTextBufferValidUtf8(buffer: Buffer): boolean {
  if (hasBinarySignature(buffer)) {
    return false;
  }

  for (let i = 0; i < buffer.length; i += 1) {
    const byte = buffer[i];
    // Reject NUL bytes and binary C0 controls other than tab (9), LF (10), CR (13).
    if (byte === 0 || (byte < 0x20 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0d)) {
      return false;
    }
  }

  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates extension AND magic bytes for `.pdf`, `.docx`, `.txt`, and `.md`.
 * Rejects mismatches, disguised binaries, empty buffers, and files > 5MB.
 */
export function validateUploadedFileTypeAndMagicBytes(
  file: UploadedSyllabusFile
): AllowedSyllabusFileType {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new SyllabusUploadValidationError("No syllabus file uploaded.");
  }

  if (file.size <= 0 || file.buffer.length === 0) {
    throw new SyllabusUploadValidationError("Uploaded syllabus file is empty.");
  }

  if (file.size > MAX_SYLLABUS_FILE_BYTES || file.buffer.length > MAX_SYLLABUS_FILE_BYTES) {
    throw new SyllabusUploadValidationError(
      "Uploaded syllabus file exceeds 5MB limit.",
      413
    );
  }

  const ext = path.extname(file.originalname || "").toLowerCase();
  const expectedType = EXTENSION_TO_TYPE[ext];
  if (!expectedType) {
    throw new SyllabusUploadValidationError(
      "Unsupported file extension. Allowed types: .pdf, .docx, .txt, .md."
    );
  }

  const buf = file.buffer;

  if (expectedType === "pdf") {
    const isPdfMagic =
      buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-";
    if (!isPdfMagic) {
      throw new SyllabusUploadValidationError(
        "File content does not match PDF magic bytes (%PDF-)."
      );
    }
    return "pdf";
  }

  if (expectedType === "docx") {
    const isZipMagic =
      buf.length >= 4 &&
      buf[0] === 0x50 &&
      buf[1] === 0x4b &&
      buf[2] === 0x03 &&
      buf[3] === 0x04;
    if (!isZipMagic) {
      throw new SyllabusUploadValidationError(
        "File content does not match DOCX/OOXML ZIP signature."
      );
    }
    return "docx";
  }

  if (!isPlainTextBufferValidUtf8(buf)) {
    throw new SyllabusUploadValidationError(
      "Text/Markdown upload contains binary bytes or invalid UTF-8 data."
    );
  }

  return expectedType;
}

/**
 * Strips C0/C1/DEL control chars (preserving newlines), collapses whitespace,
 * and truncates cleanly at `MAX_SYLLABUS_EXTRACTED_CHARS` (~30k chars).
 */
export function sanitizeSyllabusDocumentText(raw: string): {
  text: string;
  truncated: boolean;
} {
  const normalizedNewlines = raw.replace(/\r\n?/g, "\n");
  // Strip C0 controls except \n (0x0A), plus DEL (0x7F) and C1 (0x80-0x9F).
  const withoutControls = normalizedNewlines.replace(
    /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g,
    " "
  );

  const collapsed = withoutControls
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (collapsed.length > MAX_SYLLABUS_EXTRACTED_CHARS) {
    return {
      text: collapsed.slice(0, MAX_SYLLABUS_EXTRACTED_CHARS).trimEnd(),
      truncated: true,
    };
  }

  return { text: collapsed, truncated: false };
}

function inferDeterministicLevel(text: string): SkillLevel | undefined {
  const lower = text.toLowerCase();
  if (/\b(graduate|advanced|seminar|4\d\d|5\d\d|6\d\d)\b/.test(lower)) {
    return "advanced";
  }
  if (/\b(intermediate|2\d\d|3\d\d)\b/.test(lower)) {
    return "intermediate";
  }
  if (/\b(intro|introduction|beginner|fundamentals|1\d\d)\b/.test(lower)) {
    return "beginner";
  }
  return undefined;
}

const HEADING_OR_UNIT_REGEX =
  /^(?:#{1,4}\s+|(?:week|unit|module|part|chapter|lecture)\s*\d*[\s:.\-–—]+|\d{1,2}[.)]\s+)(.+)$/i;
const EXAM_LINE_REGEX =
  /\b(midterm|final\s+exam|exam\s*\d*|quiz\s*\d*|capstone\s+defense)\b/i;

/**
 * Deterministic fallback parser for clean text/markdown/docx/born-digital syllabi
 * when GEMINI_API_KEY is absent or upstream parsing is unavailable.
 */
export function parseSyllabusDeterministically(
  sanitizedText: string,
  warnings: string[]
): ParsedSyllabus {
  const lines = sanitizedText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    throw new SyllabusExtractionError(
      "Uploaded syllabus contains no readable text.",
      warnings
    );
  }

  // Filter obvious injection lines out of deterministic headings cleanly.
  const cleanLines = lines.filter(
    (line) =>
      !/ignore\s+(all\s+)?(previous|prior)\s+instructions|output\s+schema|system\s*:/i.test(
        line
      )
  );

  const firstHeadingLine = cleanLines[0] ?? lines[0];
  const courseTitle = stripControlChars(
    firstHeadingLine.replace(/^#{1,6}\s*/, "").slice(0, 160)
  );

  const units: SyllabusUnit[] = [];
  const exams: SyllabusExam[] = [];
  let currentUnit: { title: string; topics: string[]; estimatedWeeks?: number } | null =
    null;

  for (let i = 1; i < cleanLines.length; i += 1) {
    const line = cleanLines[i];

    if (EXAM_LINE_REGEX.test(line) && line.length <= 160) {
      const weekMatch = line.match(
        /\b((?:week|wk)\s*\d+|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2})\b/i
      );
      exams.push({
        title: stripControlChars(line.replace(/^[-*•#]+\s*/, "").slice(0, 160)),
        ...(weekMatch ? { weekOrDate: stripControlChars(weekMatch[1]) } : {}),
      });
      continue;
    }

    const unitMatch = line.match(HEADING_OR_UNIT_REGEX);
    if (unitMatch) {
      if (currentUnit) {
        units.push({
          title: currentUnit.title,
          topics:
            currentUnit.topics.length > 0
              ? currentUnit.topics.slice(0, 30)
              : [currentUnit.title],
          ...(currentUnit.estimatedWeeks
            ? { estimatedWeeks: currentUnit.estimatedWeeks }
            : {}),
          order: units.length + 1,
        });
      }

      const rawUnitTitle = stripControlChars(unitMatch[1]).slice(0, 160);
      const explicitWeek = /^week\s+\d+/i.test(line);
      currentUnit = {
        title: rawUnitTitle || `Unit ${units.length + 1}`,
        topics: [],
        ...(explicitWeek ? { estimatedWeeks: 1 } : {}),
      };
      continue;
    }

    const cleanedTopic = stripControlChars(
      line.replace(/^[-*•–—]\s*/, "")
    ).slice(0, 160);
    if (!cleanedTopic) continue;

    if (currentUnit) {
      if (currentUnit.topics.length < 30) {
        currentUnit.topics.push(cleanedTopic);
      }
    } else if (units.length === 0) {
      currentUnit = {
        title: courseTitle || "Core Foundations",
        topics: [cleanedTopic],
      };
    }
  }

  if (currentUnit) {
    units.push({
      title: currentUnit.title,
      topics:
        currentUnit.topics.length > 0
          ? currentUnit.topics.slice(0, 30)
          : [currentUnit.title],
      ...(currentUnit.estimatedWeeks
        ? { estimatedWeeks: currentUnit.estimatedWeeks }
        : {}),
      order: units.length + 1,
    });
  }

  if (units.length === 0 && cleanLines.length >= 2) {
    units.push({
      title: courseTitle || "Course Overview",
      topics: cleanLines
        .slice(1, 9)
        .map((line) => stripControlChars(line.replace(/^[-*•#]+\s*/, "")).slice(0, 160))
        .filter(Boolean),
      order: 1,
    });
  }

  if (units.length === 0) {
    throw new SyllabusExtractionError(
      "Could not detect any syllabus units or topics in uploaded document.",
      warnings
    );
  }

  const level = inferDeterministicLevel(sanitizedText);
  const candidate: ParsedSyllabus = {
    courseTitle: courseTitle || "Uploaded Syllabus",
    ...(level ? { level } : {}),
    units: units.slice(0, 24),
    ...(exams.length > 0 ? { exams: exams.slice(0, 12) } : {}),
    confidence: units.length >= 3 ? "medium" : "low",
    warnings: Array.from(new Set(warnings)).slice(0, 10),
    source: "fallback",
  };

  return ParsedSyllabusSchema.parse(candidate);
}

function defaultSyllabusGeminiCallerFactory(apiKey: string): SyllabusGeminiCaller {
  const ai = new GoogleGenAI({ apiKey });
  return async ({
    model,
    systemInstruction,
    prompt,
    responseSchema,
    pdfBase64,
    abortSignal,
  }) => {
    const contents = pdfBase64
      ? [createPartFromBase64(pdfBase64, "application/pdf"), prompt]
      : prompt;

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema as never,
        temperature: 0.1,
        abortSignal,
      },
    });
    return response.text ?? "";
  };
}

function isAbortOrTimeoutError(err: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) return true;
  if (err instanceof Error) {
    return (
      err.name === "AbortError" ||
      err.name === "TimeoutError" ||
      /aborted|timeout/i.test(err.message)
    );
  }
  return false;
}

function isRateLimitOrUpstreamUnavailable(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { status?: unknown; code?: unknown; message?: unknown };
  if (record.status === 429 || record.code === 429) return true;
  if (typeof record.message === "string") {
    return /\b429\b|resource_exhausted|rate limit|quota|ECONNREFUSED|ENOTFOUND|fetch failed/i.test(
      record.message
    );
  }
  return false;
}

async function runWithTimeout<T>(
  timeoutMs: number,
  controller: AbortController,
  task: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Syllabus parse timed out after ${timeoutMs}ms`);
      err.name = "AbortError";
      controller.abort(err);
      reject(err);
    }, timeoutMs);
  });
  try {
    return await Promise.race([task(controller.signal), timeoutPromise]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export function createSyllabusParseService(
  options: SyllabusParseServiceOptions = {}
) {
  const getApiKey = options.apiKey ?? (() => process.env.GEMINI_API_KEY?.trim());
  const textTimeoutMs = options.timeoutMs ?? SYLLABUS_TEXT_TIMEOUT_MS;
  const pdfTimeoutMs = options.pdfTimeoutMs ?? SYLLABUS_PDF_TIMEOUT_MS;
  const extractPdfText =
    options.extractPdfText ??
    (async (data: Uint8Array) => {
      const result = await extractPdfTextDefault(data, { mergePages: true });
      return result.text ?? "";
    });
  const extractDocxText =
    options.extractDocxText ??
    ((buffer: Buffer) => mammoth.extractRawText({ buffer }));
  const logMetadata =
    options.logMetadata ??
    ((entry: SyllabusParseMetadataLog) => {
      if (!process.env.VITEST) {
        console.info(JSON.stringify(entry));
      }
    });

  function resolveCaller(): SyllabusGeminiCaller | null {
    if (options.callGemini) return options.callGemini;
    const apiKey = getApiKey();
    if (!apiKey) return null;
    return defaultSyllabusGeminiCallerFactory(apiKey);
  }

  async function parseUploadedSyllabus(
    file: UploadedSyllabusFile
  ): Promise<ParsedSyllabus> {
    const warnings: string[] = [];
    let fileType: AllowedSyllabusFileType | "unknown" = "unknown";
    let usedPdfDocumentFallback = false;
    let pdfBase64: string | undefined;
    let sanitizedText = "";

    try {
      fileType = validateUploadedFileTypeAndMagicBytes(file);

      if (fileType === "txt" || fileType === "md") {
        const decoded = new TextDecoder("utf-8", { fatal: true }).decode(
          file.buffer
        );
        const normalized = sanitizeSyllabusDocumentText(decoded);
        sanitizedText = normalized.text;
        if (normalized.truncated) {
          warnings.push(
            `Syllabus exceeded ${MAX_SYLLABUS_EXTRACTED_CHARS} characters and was truncated.`
          );
        }
      } else if (fileType === "docx") {
        let docxResult: {
          value: string;
          messages: Array<{ type?: string; message: string }>;
        };
        try {
          docxResult = await extractDocxText(file.buffer);
        } catch {
          throw new SyllabusUploadValidationError(
            "Unable to read DOCX XML content. Ensure the file is a valid .docx document."
          );
        }
        const normalized = sanitizeSyllabusDocumentText(docxResult.value || "");
        sanitizedText = normalized.text;
        if (normalized.truncated) {
          warnings.push(
            `Syllabus exceeded ${MAX_SYLLABUS_EXTRACTED_CHARS} characters and was truncated.`
          );
        }
      } else {
        // PDF extraction with automatic Gemini inline document fallback for scanned/complex PDFs
        let extractedRaw = "";
        let pdfTextFailed = false;
        try {
          extractedRaw = await extractPdfText(Uint8Array.from(file.buffer));
        } catch {
          pdfTextFailed = true;
        }

        const normalized = sanitizeSyllabusDocumentText(extractedRaw);
        sanitizedText = normalized.text;
        if (normalized.truncated) {
          warnings.push(
            `Syllabus exceeded ${MAX_SYLLABUS_EXTRACTED_CHARS} characters and was truncated.`
          );
        }

        if (pdfTextFailed || sanitizedText.length < MIN_PDF_TEXT_FOR_DIRECT_PARSE) {
          usedPdfDocumentFallback = true;
          pdfBase64 = file.buffer.toString("base64");
          warnings.push(
            "Scanned PDF, low text quality detected; using Gemini document extraction."
          );
        }
      }

      if (!sanitizedText && !pdfBase64) {
        logMetadata({
          event: "syllabus_parse",
          fileType,
          sizeBytes: file.size,
          outcome: "empty",
          usedPdfDocumentFallback,
          warningsCount: warnings.length,
        });
        throw new SyllabusExtractionError(
          "No readable text found in uploaded syllabus.",
          warnings
        );
      }

      const caller = resolveCaller();
      if (!caller) {
        if (sanitizedText.length < 15) {
          logMetadata({
            event: "syllabus_parse",
            fileType,
            sizeBytes: file.size,
            outcome: "empty",
            usedPdfDocumentFallback,
            warningsCount: warnings.length,
          });
          throw new SyllabusExtractionError(
            "Scanned or empty PDF could not be parsed without a configured GEMINI_API_KEY.",
            warnings
          );
        }
        const fallbackResult = parseSyllabusDeterministically(
          sanitizedText,
          warnings
        );
        logMetadata({
          event: "syllabus_parse",
          fileType,
          sizeBytes: file.size,
          outcome: "success",
          usedPdfDocumentFallback,
          warningsCount: fallbackResult.warnings.length,
        });
        return fallbackResult;
      }

      const model = resolveGeminiModel();
      const timeoutMs = usedPdfDocumentFallback ? pdfTimeoutMs : textTimeoutMs;
      let retryHint: string | undefined;

      for (let attempt = 0; attempt < 2; attempt += 1) {
        const controller = new AbortController();
        try {
          const rawJsonText = await runWithTimeout(
            timeoutMs,
            controller,
            (signal) =>
              caller({
                model,
                systemInstruction: SYLLABUS_PARSE_SYSTEM_INSTRUCTION,
                prompt: buildSyllabusParsePrompt(
                  usedPdfDocumentFallback ? null : sanitizedText,
                  retryHint
                ),
                responseSchema: SYLLABUS_PARSE_RESPONSE_SCHEMA,
                ...(usedPdfDocumentFallback ? { pdfBase64 } : {}),
                abortSignal: signal,
              })
          );

          if (!rawJsonText || !rawJsonText.trim()) {
            throw new ValidationError("Empty syllabus extraction response", [
              "Empty JSON string",
            ]);
          }

          const rawObj: unknown = JSON.parse(rawJsonText);
          if (!rawObj || typeof rawObj !== "object" || Array.isArray(rawObj)) {
            throw new ValidationError("Syllabus parser did not return a JSON object", [
              "Expected object root",
            ]);
          }

          const record = rawObj as Record<string, unknown>;
          const normalizedUnits = Array.isArray(record.units)
            ? record.units.map((u, idx) =>
                u && typeof u === "object" && !Array.isArray(u)
                  ? { ...(u as Record<string, unknown>), order: idx + 1 }
                  : u
              )
            : record.units;

          const parsed = ParsedSyllabusSchema.safeParse({
            ...record,
            units: normalizedUnits,
            confidence: usedPdfDocumentFallback && record.confidence === "high"
              ? "medium"
              : record.confidence,
            warnings: Array.from(new Set(warnings)),
            source: "live",
          });

          if (!parsed.success) {
            const issues = parsed.error.issues.map(
              (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
            );
            throw new ValidationError("ParsedSyllabus validation failed", issues);
          }

          logMetadata({
            event: "syllabus_parse",
            fileType,
            sizeBytes: file.size,
            outcome: "success",
            usedPdfDocumentFallback,
            warningsCount: parsed.data.warnings.length,
          });
          return parsed.data;
        } catch (err: unknown) {
          if (
            isAbortOrTimeoutError(err, controller.signal) ||
            isRateLimitOrUpstreamUnavailable(err)
          ) {
            break;
          }
          retryHint =
            err instanceof ValidationError
              ? err.issues.slice(0, 4).join("; ")
              : err instanceof Error
                ? err.message
                : "Malformed JSON output";
        }
      }

      // Live model failed/timed out: fall back deterministically if selectable text exists
      if (sanitizedText.length >= 15) {
        warnings.push(
          "Live AI syllabus parser unavailable; extracted outline deterministically."
        );
        const fallbackResult = parseSyllabusDeterministically(
          sanitizedText,
          warnings
        );
        logMetadata({
          event: "syllabus_parse",
          fileType,
          sizeBytes: file.size,
          outcome: "success",
          usedPdfDocumentFallback,
          warningsCount: fallbackResult.warnings.length,
        });
        return fallbackResult;
      }

      logMetadata({
        event: "syllabus_parse",
        fileType,
        sizeBytes: file.size,
        outcome: "empty",
        usedPdfDocumentFallback,
        warningsCount: warnings.length,
      });
      throw new SyllabusExtractionError(
        "Unable to extract instructional units from uploaded syllabus.",
        warnings
      );
    } catch (err: unknown) {
      if (err instanceof SyllabusUploadValidationError) {
        logMetadata({
          event: "syllabus_parse",
          fileType,
          sizeBytes: file?.size ?? 0,
          outcome: "rejected",
          usedPdfDocumentFallback,
          warningsCount: warnings.length,
        });
      }
      throw err;
    } finally {
      // Scrub in-memory upload buffer immediately after processing.
      if (file?.buffer && Buffer.isBuffer(file.buffer)) {
        file.buffer.fill(0);
      }
      pdfBase64 = undefined;
    }
  }

  return { parseUploadedSyllabus };
}

export type SyllabusParseService = ReturnType<typeof createSyllabusParseService>;
