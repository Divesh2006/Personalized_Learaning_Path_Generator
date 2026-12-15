import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import {
  MAX_SYLLABUS_FILE_BYTES,
  SyllabusExtractionError,
  SyllabusUploadValidationError,
  type SyllabusParseService,
} from "../services/syllabusParseService.js";

export function createSyllabusRouter(syllabusParseService: SyllabusParseService) {
  const router = Router();

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_SYLLABUS_FILE_BYTES,
      files: 1,
    },
  });

  const handleMultipartUpload = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    upload.single("file")(req, res, (err: unknown) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          res.status(413).json({
            error: "Uploaded syllabus file exceeds 5MB limit.",
          });
          return;
        }
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
          res.status(400).json({
            error: "Upload exactly one syllabus file in the 'file' field.",
          });
          return;
        }
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    });
  };

  router.post(
    "/parse",
    handleMultipartUpload,
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.file) {
        res.status(400).json({
          error: "Missing syllabus file in multipart field 'file'.",
        });
        return;
      }

      try {
        const parsed = await syllabusParseService.parseUploadedSyllabus({
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          buffer: req.file.buffer,
        });
        res.status(200).json(parsed);
      } catch (err: unknown) {
        if (err instanceof SyllabusUploadValidationError) {
          res.status(err.statusCode).json({ error: err.message });
          return;
        }
        if (err instanceof SyllabusExtractionError) {
          res.status(422).json({
            error: err.message,
            warnings: err.warnings,
          });
          return;
        }
        next(err);
      }
    }
  );

  return router;
}
