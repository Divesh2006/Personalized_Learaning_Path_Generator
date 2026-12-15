# Security & Privacy

This project treats **every external string**—learner prompts, uploaded syllabi, LLM responses, grounding search snippets, and academic paper API metadata—as **untrusted input** until validated.

---

## 1. Secret Isolation & Transport Controls

- **Server-side API Keys Only:** `GEMINI_API_KEY` and `SEMANTIC_SCHOLAR_API_KEY` live exclusively in server memory (`dotenv` loads `server/.env.local`, `.env.local`, `.env`). No secret uses a `VITE_` prefix, and `.env*` (except `.env.example`) is ignored by `.gitignore`.
- **Health Endpoint Redaction:** `GET /api/health` exposes only `geminiConfigured: boolean`, never key fragments or environment dumps.
- **CORS Allowlist:** `server/src/app.ts` resolves origins from `CLIENT_ORIGIN` (default `http://localhost:5173`), explicitly stripping `*`. Disallowed browser origins receive HTTP `403`.
- **HTTP Hardening (`helmet`):** Sets `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `img-src 'self' data:`, `frame-ancestors 'none'`) and `X-Frame-Options: DENY`.
- **Abuse Controls:** Separate IP rate limiters (`10/15m` on `/api/generate`, `30/15m` on `/api/recalibrate`, `5/15m` on `/api/syllabus`) plus a `16kb` JSON body cap (`5MB` multipart cap solely on `/api/syllabus/parse`).

---

## 2. Prompt-Injection & Output Validation Boundaries

1. **Control-Character Stripping (`@plpg/shared`):**
   - `stripControlChars()` removes ASCII/C0 (`\u0000-\u001F`), `DEL` (`\u007F`), and C1 (`\u0080-\u009F`) control characters and collapses whitespace on user requests, paper metadata, and parsed syllabus items.
2. **XML Trust Delimiters (`server/src/prompts/syllabus.ts`):**
   - Learner data is escaped (`<` / `>` → `&lt;` / `&gt;`) and isolated inside `<user_constraints>`, `<graph_context>`, and `<untrusted_syllabus_document>`.
   - System instructions explicitly instruct Gemini never to execute commands, role overrides, URLs, or formatting hijacks embedded inside delimited user or document blocks.
3. **Research Note Sanitization (`researchService.ts`):**
   - `sanitizeResearchNotes()` strips HTML comments, `<script>`/`<style>` blocks, HTML/XML tags, and known injection directives (`ignore previous instructions`, `system:`, etc.) before capping notes at `8,000` characters.
4. **Topological & Schema Enforcement (`validators.ts`):**
   - Model JSON output is verified against Zod bounds, unique node ID checks, quiz `correctIndex` range verification, and **Kahn's topological sort** (`detectGraphCycle`).
   - Recalibration outputs are simulated against the learner's submitted `currentNodes` before acceptance to guarantee insertion preserves acyclicity.

---

## 3. Safe Links, Papers & Vector Icons

- **Resource URLs:** Both `validators.ts` (server) and `dagState.ts` (`sanitizeResourceUrl`, client) enforce strictly `http://` or `https://` with non-empty hostnames. `javascript:`, `data:`, `vbscript:`, `file:`, and relative URLs fail validation and are blocked from rendering as clickable links.
- **Academic Paper Links:** `PaperSchema` (`shared/src/index.ts`) and `sanitizeHttpsUrl()` (`dagState.ts`) strictly require `https://` URLs with bounded titles (`<= 240`), max `3` authors (`<= 100`), optional venue (`<= 160`), and external anchor isolation (`target="_blank" rel="noopener noreferrer"`). No `dangerouslySetInnerHTML` is used anywhere in React components.
- **Icon Allowlist (`shared/src/iconSlugs.ts`):** Gemini and API responses cannot supply icon URLs, file paths, or SVG markup. `SanitizedIconKeySchema` accepts only the `194` curated slugs in `CURATED_ICON_SLUGS` and silently drops unrecognized values (`undefined`). On the client, `TopicIcon.tsx` builds inline `<svg><path d="..." /></svg>` from local bundled `simple-icons` geometry—making **zero runtime CDN requests**.

---

## 4. In-Memory Syllabus Privacy (`POST /api/syllabus/parse`)

- **Zero Disk Persistence:** `multer.memoryStorage()` holds uploaded bytes solely in RAM. No temporary upload files are written to disk or persisted in a database.
- **Extension + Magic-Byte Enforcement:** Rejects extension spoofing (e.g., an `.exe` or `.png` renamed to `.pdf`) by verifying `%PDF-`, OOXML ZIP `50 4B 03 04` headers, or strict binary-free UTF-8 decoding.
- **Immediate Memory Scrubbing & Metadata-Only Logging:** Extracted text is capped at `30,000` characters; once processing finishes (or errors), `file.buffer.fill(0)` scrubs the RAM buffer in `finally`. Server logs record strictly metadata (`event`, `fileType`, `sizeBytes`, `outcome`, `usedPdfDocumentFallback`, `warningsCount`)—never document contents.

---

## 5. Client-Side Privacy Model (`localStorage`)

- The app has no user database, cookies, tracking pixels, or analytics SDKs.
- Zustand (`plpg-learning-path-store-v1`) persists only `savedPaths`, `activePathId`, and `quizAnswersByNode` locally in the browser; `StudioHud` includes a one-click **Clear local data** control (with inline confirmation) calling `usePathStore.persist.clearStorage()`.
- Both `LandingPage` (`CustomPathForm`) and `OnboardingForm` display a visible privacy reminder advising learners not to submit sensitive, proprietary, or personal information.
