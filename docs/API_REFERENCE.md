# API Reference

All routes are mounted under `/api` on Express (`PORT=3001` by default). During development, Vite (`:5173`) proxies `/api/*` to `http://127.0.0.1:3001`.

Shared request and response Zod schemas live in [shared/src/index.ts](../shared/src/index.ts) and are enforced server-side and validated client-side in [client/src/api/client.ts](../client/src/api/client.ts).

---

## Global Middleware & Limits

- **Security Headers:** Configured via `helmet` (strict CSP: `default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `connect-src 'self'`, `img-src 'self' data:`, `frame-ancestors 'none'`, plus `X-Frame-Options: DENY`).
- **CORS:** Restricted to comma-separated origins in `CLIENT_ORIGIN` (defaults to `http://localhost:5173`; wildcard `*` is stripped). Requests without an `Origin` header (e.g., `curl`, health checks, Vite server proxy) are allowed.
- **JSON Payload Cap:** `16kb` across all JSON routes (`413 Payload Too Large` on overflow).
- **Proxy Handling:** `app.set("trust proxy", 1)` for accurate rate-limiting behind reverse proxies.

---

## Endpoints Summary

| Endpoint | Method | Rate Limit (15m / IP) | Payload Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | None | — | Liveness check & key status |
| `/api/generate` | `POST` | `10` | `16kb` JSON | Generate validated 6–14 node learning DAG |
| `/api/recalibrate` | `POST` | `30` | `16kb` JSON | Generate remedial module upstream of failed node |
| `/api/syllabus/parse` | `POST` | `5` | `5MB` multipart (`file`) | Extract structured outline from PDF/DOCX/TXT/MD |

---

## 1. `GET /api/health`

Returns server readiness metadata without revealing secrets.

### Response (`200 OK`)

```json
{
  "status": "ok",
  "timestamp": "2026-12-15T10:15:00.000Z",
  "version": "1.0.0",
  "geminiConfigured": false
}
```

### Example

```bash
curl -s http://localhost:3001/api/health
```

---

## 2. `POST /api/generate`

Generates a prerequisite-ordered curriculum DAG (`6` to `14` modules live, or matched fallback template of `9`–`10` modules) validated via Zod, safe URL rules, quiz bounds checks, and Kahn's topological sort. Enriches top-layer modules with Semantic Scholar/OpenAlex papers on `advanced` or research-oriented `intermediate` topics (never on `beginner`).

- **Rate Limit:** `10` requests per `15` minutes per IP (`429` JSON error when exceeded).
- **Timeouts & Retries:** `9000ms` per Gemini attempt, max `1` retry on validation error, immediate fallback on `429`/network failure/timeout or unset `GEMINI_API_KEY`.

### Request Body (`GenerateRequestSchema`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `topic` | `string` | `1..100` characters (trimmed, control chars stripped) |
| `level` | `"beginner" \| "intermediate" \| "advanced"` | Required enum |
| `goal` | `string` | `1..200` characters (trimmed, control chars stripped) |
| `weeklyHours` | `integer` | `1..60` |

### Response (`200 OK`, `GenerateResponseSchema`)

```json
{
  "source": "fallback",
  "path": {
    "pathId": "8a53c430-628f-419b-9a97-e93c2986aa90",
    "topic": "Machine Learning",
    "level": "intermediate",
    "goal": "Train, evaluate, and deploy classical and neural models with PyTorch.",
    "weeklyHours": 8,
    "iconKey": "pytorch",
    "category": "ml",
    "nodes": [
      {
        "id": "ml-1",
        "title": "Python & NumPy Vectorization",
        "description": "...",
        "prerequisites": [],
        "estimatedHours": 4,
        "status": "available",
        "isRemedial": false,
        "iconKey": "numpy",
        "category": "ml",
        "resources": [
          {
            "title": "NumPy Quickstart Tutorial",
            "url": "https://numpy.org/doc/stable/user/quickstart.html",
            "type": "docs"
          }
        ],
        "papers": [
          {
            "title": "Attention Is All You Need",
            "authors": ["Ashish Vaswani", "Noam Shazeer", "Niki Parmar"],
            "year": 2017,
            "venue": "NeurIPS",
            "url": "https://arxiv.org/abs/1706.03762",
            "citationCount": 140000
          }
        ],
        "checkpointQuiz": [
          {
            "question": "...",
            "options": ["Option A", "Option B", "Option C"],
            "correctIndex": 0
          }
        ]
      }
    ]
  }
}
```

### Error Responses

- `400 Bad Request`: Zod validation failure `{ "error": "Invalid request payload", "issues": [...] }` or `"Malformed JSON payload"`.
- `413 Payload Too Large`: `{ "error": "Request body exceeds 16kb limit" }`.
- `429 Too Many Requests`: Rate limit exceeded.

### Example

```bash
curl -s -X POST http://localhost:5173/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Distributed Systems",
    "level": "advanced",
    "goal": "Design fault-tolerant consensus and replication services",
    "weeklyHours": 10
  }'
```

---

## 3. `POST /api/recalibrate`

Generates **one** targeted remedial module (`isRemedial: true`, `status: "available"`) in response to a failed checkpoint quiz and validates against `currentNodes` that inserting it upstream introduces zero cycles and preserves unique IDs.

- **Rate Limit:** `30` requests per `15` minutes per IP.

### Request Body (`RecalibrateRequestSchema`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `pathId` | `string (UUID)` | Path UUID |
| `failedNodeId` | `string` | `1..64` chars; must exist in `currentNodes` |
| `failedQuestion` | `string` | `1..500` chars (trimmed, control chars stripped) |
| `currentNodes` | `NodeSummary[]` | `1..30` items with unique `id`, `title`, `prerequisites`, `status`, `isRemedial` |

### Response (`200 OK`, `RecalibrateResponseSchema`)

```json
{
  "source": "fallback",
  "newNode": {
    "id": "rem-ml-2-1",
    "title": "Prerequisite Review: Calculus & Gradient Optimization",
    "description": "Targeted reinforcement created after missing \"...\"",
    "prerequisites": ["ml-1"],
    "estimatedHours": 1.5,
    "status": "available",
    "isRemedial": true,
    "iconKey": "python",
    "category": "ml",
    "resources": [
      {
        "title": "Google Machine Learning Crash Course",
        "url": "https://developers.google.com/machine-learning/crash-course",
        "type": "course"
      }
    ],
    "checkpointQuiz": [
      {
        "question": "...",
        "options": ["...", "...", "..."],
        "correctIndex": 0
      }
    ]
  },
  "updatedPrerequisites": {
    "targetNodeId": "ml-2",
    "addPrereqId": "rem-ml-2-1"
  }
}
```

### Error Responses

- `400 Bad Request`: Missing target node ID, duplicate IDs in `currentNodes`, or schema violations.
- `413 Payload Too Large`: Body exceeds `16kb`.
- `429 Too Many Requests`: Rate limit exceeded.

---

## 4. `POST /api/syllabus/parse`

Parses an uploaded syllabus file purely in memory and extracts structured `units` and optional `exams`. Note: This backend API is active and tested; the `"Upload syllabus"` button in `CustomPathForm` is currently held in a `"Coming soon"` state in the UI.

- **Rate Limit:** `5` requests per `15` minutes per IP.
- **Upload Format:** `multipart/form-data` with single field `file`.
- **Supported Types & Validation:** `.pdf` (`%PDF-` magic bytes), `.docx` (OOXML ZIP `50 4B 03 04` signature), `.txt` / `.md` (valid UTF-8 without binary signatures or NUL controls). Maximum size `5MB`.

### Response (`200 OK`, `ParsedSyllabusSchema`)

```json
{
  "courseTitle": "CS 240: Distributed Systems",
  "level": "advanced",
  "units": [
    {
      "title": "Unit 1: Logical Clocks & Snapshots",
      "topics": ["Lamport Timestamps", "Vector Clocks", "Chandy-Lamport"],
      "estimatedWeeks": 2,
      "order": 1
    }
  ],
  "exams": [
    {
      "title": "Midterm Exam",
      "weekOrDate": "Week 6"
    }
  ],
  "confidence": "high",
  "warnings": [],
  "source": "live"
}
```

*(When `GEMINI_API_KEY` is unset or times out and selectable text is present, `source` becomes `"fallback"` with an explanatory entry in `warnings`.)*

### Error Responses

- `400 Bad Request`: Missing `file`, wrong file count, unsupported extension, or magic-byte / UTF-8 mismatch.
- `413 Payload Too Large`: Uploaded file exceeds `5MB`.
- `422 Unprocessable Entity`: `{ "error": "Unable to extract instructional units from uploaded syllabus.", "warnings": [...] }` when a document contains no extractable instructional content.
- `429 Too Many Requests`: Rate limit exceeded.

### Example

```bash
curl -s -X POST http://localhost:3001/api/syllabus/parse \
  -F "file=@./my-course-syllabus.pdf"
```
