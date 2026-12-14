import { Router, type NextFunction, type Request, type Response } from "express";
import {
  RecalibrateRequestSchema,
  RecalibrateResponseSchema,
} from "../schemas/index.js";
import {
  InvalidTargetNodeError,
  type CurriculumService,
} from "../services/curriculumService.js";

export function createRecalibrateRouter(curriculumService: CurriculumService) {
  const router = Router();

  router.post("/", async (req: Request, res: Response, next: NextFunction) => {
    const parsed = RecalibrateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid recalibration payload",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
      return;
    }

    const seenIds = new Set<string>();
    for (const node of parsed.data.currentNodes) {
      if (seenIds.has(node.id)) {
        res.status(400).json({
          error: "Invalid recalibration payload",
          issues: [
            {
              path: "currentNodes",
              message: `Duplicate node id "${node.id}" in currentNodes`,
            },
          ],
        });
        return;
      }
      seenIds.add(node.id);
    }

    if (!seenIds.has(parsed.data.failedNodeId)) {
      res.status(400).json({
        error: "Invalid recalibration payload",
        issues: [
          {
            path: "failedNodeId",
            message: `Node "${parsed.data.failedNodeId}" does not exist in currentNodes`,
          },
        ],
      });
      return;
    }

    try {
      const result = await curriculumService.recalibratePath(parsed.data);
      const validatedResponse = RecalibrateResponseSchema.parse(result);
      res.status(200).json(validatedResponse);
    } catch (err) {
      if (err instanceof InvalidTargetNodeError) {
        res.status(400).json({
          error: "Invalid recalibration payload",
          issues: [{ path: "failedNodeId", message: err.message }],
        });
        return;
      }
      next(err);
    }
  });

  return router;
}
