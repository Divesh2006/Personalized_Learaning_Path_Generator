import {
  GenerateRequestSchema,
  GenerateResponseSchema,
  HealthResponseSchema,
  ParsedSyllabusSchema,
  RecalibrateRequestSchema,
  RecalibrateResponseSchema,
  type GenerateRequest,
  type GenerateResponse,
  type HealthResponse,
  type ParsedSyllabus,
  type RecalibrateRequest,
  type RecalibrateResponse,
} from "@plpg/shared";

const TRANSIENT_RETRY_DELAY_MS = 350;

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      error?: unknown;
      issues?: Array<{ message?: string }>;
      warnings?: unknown;
    };
    if (typeof body.error === "string" && body.error.trim()) {
      if (Array.isArray(body.issues) && body.issues[0]?.message) {
        return `${body.error}: ${body.issues[0].message}`;
      }
      if (
        Array.isArray(body.warnings) &&
        typeof body.warnings[0] === "string" &&
        body.warnings[0].trim()
      ) {
        return `${body.error} ${body.warnings[0]}`;
      }
      return body.error;
    }
  } catch {
    // Non-JSON responses (e.g. Vite proxy ECONNREFUSED 500/502) fall through cleanly.
  }

  if (response.status >= 500) {
    return `API server unavailable (HTTP ${response.status}). Make sure the backend is running via "npm run dev" (port 3001).`;
  }
  return `Request failed with status ${response.status}`;
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

function sleepWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0 || signal?.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

async function fetchWithRetry(
  url: string,
  init: RequestInit
): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err: unknown) {
    if (isAbortError(err) || init.signal?.aborted) {
      throw err;
    }
    // Survive a brief dev-server reload or transient socket reset by retrying once.
    await sleepWithSignal(TRANSIENT_RETRY_DELAY_MS, init.signal ?? undefined);
    if (init.signal?.aborted) {
      throw err;
    }
    try {
      return await fetch(url, init);
    } catch (retryErr: unknown) {
      if (isAbortError(retryErr)) {
        throw retryErr;
      }
      throw new ApiClientError(
        `Cannot reach API server at ${url}. Start the full app with "npm run dev" so the Express server runs on port 3001.`,
        0
      );
    }
  }
}

async function requestJson<T>(
  url: string,
  init: RequestInit,
  validate: (payload: unknown) => T
): Promise<T> {
  const response = await fetchWithRetry(url, init);

  if (!response.ok) {
    throw new ApiClientError(
      await parseErrorMessage(response),
      response.status
    );
  }

  const data: unknown = await response.json();
  return validate(data);
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson(
    "/api/health",
    {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    },
    (data) => HealthResponseSchema.parse(data)
  );
}

export async function generateLearningPath(
  input: GenerateRequest,
  signal?: AbortSignal
): Promise<GenerateResponse> {
  const validatedBody = GenerateRequestSchema.parse(input);
  return requestJson(
    "/api/generate",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(validatedBody),
      signal,
    },
    (data) => GenerateResponseSchema.parse(data)
  );
}

export async function recalibrateLearningPath(
  input: RecalibrateRequest,
  signal?: AbortSignal
): Promise<RecalibrateResponse> {
  const validatedBody = RecalibrateRequestSchema.parse(input);
  return requestJson(
    "/api/recalibrate",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(validatedBody),
      signal,
    },
    (data) => RecalibrateResponseSchema.parse(data)
  );
}

export async function parseSyllabusFile(
  file: File,
  signal?: AbortSignal
): Promise<ParsedSyllabus> {
  const formData = new FormData();
  formData.append("file", file);

  return requestJson(
    "/api/syllabus/parse",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      body: formData,
      signal,
    },
    (data) => ParsedSyllabusSchema.parse(data)
  );
}
