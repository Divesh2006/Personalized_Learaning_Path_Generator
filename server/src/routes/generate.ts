import { Router, type NextFunction, type Request, type Response } from "express";
import {
  GenerateRequestSchema,
  GenerateResponseSchema,
} from "../schemas/index.js";
import type { CurriculumService } from "../services/curriculumService.js";

export function createGenerateRouter(curriculumService: CurriculumService) {
  const router = Router();

  router.post("/", async (req: Request, res: Response, next: NextFunction) => {
    const parsed = GenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid request payload",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const result = await curriculumService.generatePath(parsed.data);
      const validatedResponse = GenerateResponseSchema.parse(result);
      res.status(200).json(validatedResponse);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
