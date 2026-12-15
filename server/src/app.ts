import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { createGenerateRouter } from "./routes/generate.js";
import { createRecalibrateRouter } from "./routes/recalibrate.js";
import { createSyllabusRouter } from "./routes/syllabus.js";
import { HealthResponseSchema } from "./schemas/index.js";
import {
  createCurriculumService,
  type CurriculumService,
} from "./services/curriculumService.js";
import {
  createSyllabusParseService,
  type SyllabusParseService,
} from "./services/syllabusParseService.js";

export interface AppConfig {
  clientOrigins?: string[];
  curriculumService?: CurriculumService;
  syllabusParseService?: SyllabusParseService;
  generateRateLimitMax?: number;
  recalibrateRateLimitMax?: number;
  syllabusRateLimitMax?: number;
}

function resolveAllowedOrigins(explicitOrigins?: string[]): string[] {
  if (explicitOrigins && explicitOrigins.length > 0) {
    return explicitOrigins;
  }
  const raw = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== "*");
}

export function createApp(config: AppConfig = {}) {
  const app = express();
  const allowedOrigins = resolveAllowedOrigins(config.clientOrigins);
  const curriculumService =
    config.curriculumService ?? createCurriculumService();
  const syllabusParseService =
    config.syllabusParseService ?? createSyllabusParseService();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          connectSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
          frameAncestors: ["'none'"],
        },
      },
      frameguard: { action: "deny" },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (e.g., curl, health checks, Vite server proxy) with no Origin header.
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("CORS origin denied"));
      },
      methods: ["GET", "POST", "OPTIONS"],
      credentials: false,
    })
  );

  app.use(express.json({ limit: "16kb" }));

  const generateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.generateRateLimitMax ?? 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: "Too many path generation requests. Please try again in 15 minutes.",
    },
  });

  const recalibrateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.recalibrateRateLimitMax ?? 30,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: "Too many recalibration requests. Please try again shortly.",
    },
  });

  const syllabusLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.syllabusRateLimitMax ?? 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: "Too many syllabus upload requests. Please try again in 15 minutes.",
    },
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    const payload = HealthResponseSchema.parse({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
    res.status(200).json(payload);
  });

  app.use(
    "/api/generate",
    generateLimiter,
    createGenerateRouter(curriculumService)
  );

  app.use(
    "/api/recalibrate",
    recalibrateLimiter,
    createRecalibrateRouter(curriculumService)
  );

  app.use(
    "/api/syllabus",
    syllabusLimiter,
    createSyllabusRouter(syllabusParseService)
  );

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(
    (
      err: Error & { type?: string; status?: number },
      _req: Request,
      res: Response,
      _next: NextFunction
    ) => {
      if (err.type === "entity.too.large" || err.status === 413) {
        res.status(413).json({ error: "Request body exceeds 16kb limit" });
        return;
      }
      if (err instanceof SyntaxError && "body" in err) {
        res.status(400).json({ error: "Malformed JSON payload" });
        return;
      }
      if (err.message === "CORS origin denied") {
        res.status(403).json({ error: "Origin not allowed" });
        return;
      }
      res.status(500).json({ error: "Internal server error" });
    }
  );

  return app;
}
