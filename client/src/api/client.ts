import {
  GenerateRequestSchema,
  GenerateResponseSchema,
  HealthResponseSchema,
  RecalibrateRequestSchema,
  RecalibrateResponseSchema,
  type GenerateRequest,
  type GenerateResponse,
  type HealthResponse,
  type RecalibrateRequest,
  type RecalibrateResponse,
} from "@plpg/shared";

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
    };
    if (typeof body.error === "string" && body.error.trim()) {
      if (Array.isArray(body.issues) && body.issues[0]?.message) {
        return `${body.error}: ${body.issues[0].message}`;
      }
      return body.error;
    }
  } catch {
    // Ignore non-JSON error responses.
  }
  return `Request failed with status ${response.status}`;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch("/api/health", {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    throw new ApiClientError(
      await parseErrorMessage(response),
      response.status
    );
  }

  const data: unknown = await response.json();
  return HealthResponseSchema.parse(data);
}

export async function generateLearningPath(
  input: GenerateRequest,
  signal?: AbortSignal
): Promise<GenerateResponse> {
  const validatedBody = GenerateRequestSchema.parse(input);
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(validatedBody),
    signal,
  });

  if (!response.ok) {
    throw new ApiClientError(
      await parseErrorMessage(response),
      response.status
    );
  }

  const data: unknown = await response.json();
  return GenerateResponseSchema.parse(data);
}

export async function recalibrateLearningPath(
  input: RecalibrateRequest,
  signal?: AbortSignal
): Promise<RecalibrateResponse> {
  const validatedBody = RecalibrateRequestSchema.parse(input);
  const response = await fetch("/api/recalibrate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(validatedBody),
    signal,
  });

  if (!response.ok) {
    throw new ApiClientError(
      await parseErrorMessage(response),
      response.status
    );
  }

  const data: unknown = await response.json();
  return RecalibrateResponseSchema.parse(data);
}
