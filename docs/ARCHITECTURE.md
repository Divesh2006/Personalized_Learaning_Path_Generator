# System Architecture

This document details how the **Personalized Learning Path Generator** (`plpg/`) coordinates shared validation contracts, backend AI synthesis and fallback pipelines, 3D topological rendering, camera choreography, pin de-overlapping, and client-side state persistence.

---

## 1. Monorepo Workspaces

The repository uses npm workspaces (`package.json`) with three packages:

| Workspace | Package Name | Responsibility |
| :--- | :--- | :--- |
| `shared/` | `@plpg/shared` | Single source of truth for Zod schemas (`LearningPathSchema`, `LearningNodeSchema`, `GenerateRequestSchema`, `RecalibrateRequestSchema`, `ParsedSyllabusSchema`, `PaperSchema`, `HealthResponseSchema`), control-character sanitization (`stripControlChars`), HTTPS checking (`isHttpsUrl`), and the curated `194`-slug icon allowlist (`CURATED_ICON_SLUGS` + `resolveIconKey`). |
| `server/` | `@plpg/server` | Express API (`app.ts` / `index.ts`), Helmet CSP + CORS allowlist + endpoint rate limiters, Gemini synthesis & retry (`curriculumService.ts`), Kahn DAG validators (`validators.ts`), `3` fallback curricula (`fallbackPaths.ts`), Semantic Scholar/OpenAlex paper enrichment (`papersService.ts`), in-memory syllabus extraction (`syllabusParseService.ts`), and standalone Google Search grounding (`researchService.ts` + `sourcePolicy.ts`). |
| `client/` | `@plpg/client` | React 19 + Vite UI (`LandingPage`, `HeroDagStudio`, `CustomPathForm`, `StudioHud`, `NodeDrawer`, `ListView`, `OnboardingForm`), Three.js / `@react-three/fiber` + `@react-three/drei` 3D scene (`GraphCanvas`, `CameraRig`, `NodeMesh`), Zustand `localStorage` persistence (`pathStore.ts`), inline SVG brand icons (`icons/`), and deterministic layout & DAG logic (`utils/`). |

In development (`npm run dev`), Vite on `:5173` proxies `/api/*` directly to `http://127.0.0.1:3001`, while `server` watches `src/index.ts` with `--exclude '../shared/dist/**'` so initial `@plpg/shared` compilation does not trigger mid-request Express restarts.

---

## 2. Backend Pipelines & Resilience

### 2.1 Curriculum Generation & Recalibration (`curriculumService.ts`)

1. **Request validation:** Route handlers parse bodies with `GenerateRequestSchema` or `RecalibrateRequestSchema` (and check for duplicate node IDs or missing `failedNodeId`).
2. **Gemini JSON-mode synthesis:** When `GEMINI_API_KEY` is configured, `@google/genai` (`gemini-3.5-flash-lite` by default, overridable via `GEMINI_MODEL`) executes with `responseMimeType: "application/json"`, a compact `responseSchema`, `temperature: 0.2`, and a `9000ms` `AbortController` timeout.
3. **Validation retry & fast fallback:**
   - Schema, URL, quiz-range, module-count (`6..14`), or topological cycle errors trigger **1 automatic retry** passing `<validation_feedback>` hints back to Gemini.
   - Timeout (`AbortError`), `429` rate limit, network failures, or a missing `GEMINI_API_KEY` bypass retry and immediately resolve deterministically:
     - **Generate:** `matchFallbackPath()` scores topic (`3x` weight) and goal (`1x` weight) keywords against `FALLBACK_PATHS`: `Full-Stack Web Dev` (`10` modules), `Machine Learning` (`10` modules), and `UI/UX Engineering` (`9` modules), clamping `weeklyHours` to `1..60`.
     - **Recalibrate:** `buildFallbackRemedialResponse()` creates a unique `rem-<node>-<n>` node inheriting `targetNode.prerequisites`, attaches context-matched official documentation links, and builds a 2-question diagnostic quiz.
4. **Metadata enrichment:** Both live and fallback outputs run `resolveIconKey()` + `inferTopicCategory()` so every path and node receives valid icon/category hints within the `194`-slug allowlist.
5. **Validator gate:** Every outgoing payload passes `validateLearningPath()` or `validateRecalibrateAgainstGraph()`, including **Kahn's algorithm** (`detectGraphCycle`) simulating insertion before returning HTTP `200`.

### 2.2 Optional Key Papers Enrichment (`papersService.ts`)

```mermaid
flowchart TD
    Req["Generated LearningPath + Effective Skill Level"] --> Check{"level === 'beginner'?"}
    Check -->|Yes| Skip["Return path untouched"]
    Check -->|No| Match{"level === 'advanced' OR<br/>research-oriented topic?"}
    Match -->|No| Skip
    Match -->|Yes| Select["Select top 3 non-remedial nodes<br/>from highest topological layers"]
    Select --> S2["Semantic Scholar Graph API<br/>(4s timeout, concurrency 2, 24h cache)"]
    S2 -->|">= 1 paper"| Filter["Keep recent (<= 10 yrs) OR foundational (>= 500 citations)<br/>Sanitize <= 3 HTTPS papers via PaperSchema"]
    S2 -->|"Empty / 429 / Error"| OA["OpenAlex Works API Fallback<br/>(4s timeout)"]
    OA --> Filter
    OA -->|"Error"| Silent["Skip silently (never blocks generation)"]
```

### 2.3 Syllabus Upload Parsing (`POST /api/syllabus/parse`)

- Handled via `multer.memoryStorage()` (`5MB` max, single `file` field, never written to disk).
- Validates **both** file extension (`.pdf`, `.docx`, `.txt`, `.md`) and binary magic bytes / UTF-8 validity.
- Extracts text cleanly (`unpdf` for selectable PDF text, `mammoth` for DOCX, strict UTF-8 decoder for TXT/MD), truncates to `30,000` characters while preserving newlines, and detects scanned/low-text PDFs (`< 120` chars) to switch automatically to Gemini inline PDF binary input.
- Falls back to deterministic heading/unit outline extraction (`parseSyllabusDeterministically`) if `GEMINI_API_KEY` is absent or upstream calls time out, and scrubs `file.buffer.fill(0)` in `finally`.

### 2.4 Standalone Grounded Web Research Service (`researchService.ts` + `sourcePolicy.ts`)

Built and unit-tested (`9` tests in `researchService.test.ts`), this module executes Gemini with `{ googleSearch: {} }`, extracts URLs from `groundingMetadata.groundingChunks`, filters/ranks up to `15` sources using `DEFAULT_SOURCE_POLICY` (`deniedDomains`, `preferredDomains`, `reputableCourseDomains`), and strips HTML/comments/prompt-injection lines up to `8,000` characters. Currently standalone and ready to compose ahead of `curriculumService.generatePath`.

---

## 3. Client Architecture & 3D Engine

### 3.1 Layered DAG Layout (`client/src/utils/layoutEngine.ts`)

`computeGraphLayout(nodes)` deterministically maps any validated DAG into 3D coordinates without force-simulation jitter:
- **Y axis (Topological depth):** Longest prerequisite chain depth (`BASE_Y = 0.7`, `LAYER_STEP_Y = 2.8`), placing entry modules at Layer `0` and synthesis modules near the crown.
- **X axis (Barycenter ordering):** Nodes inside each layer sort by the mean X coordinate of their prerequisites to minimize edge crossings (`NODE_SPACING_X = 3.5`), nudging single-node layers smoothly toward their parent centroid.
- **Z axis (Concave arc separation):** Multi-node layers arrange along `((-Math.cos(normalized * Math.PI) + 0.5) * 1.6)` so sibling modules separate in depth during 3/4 and orbital views. Remedial nodes offset forward (`z = 0.65`) when alone.

### 3.2 Three-Level Guided Camera Rig (`CameraRig.tsx` + `tourLevels.ts`)

| View State | Framing Behavior | Interaction Rules |
| :--- | :--- | :--- |
| **`overview`** | `computeOverviewPose()` computes distance (`min 10`) to fit the expanded `Box3` graph bounds at `32°` azimuth / `24°` elevation (`42°` FOV). | Orbit enabled (`CameraControls`); mouse wheel dolly disabled (`ACTION.NONE`) to keep overview stable. |
| **`layer`** | `computeLayerPose()` frames all nodes in `activeLayerIndex` plus their direct prerequisite parents and dependent children (`20°` azimuth / `13°` elevation). | Smooth `1100ms` cubic-eased transition (`easeInOutCubic`); flights between `overview` and `layer` add a sinusoidal `+1.5` unit vertical arc (`computeFlightArcY`). Wheel dolly enabled. |
| **`module`** | `computeModulePose()` positions camera `10` units from the selected node at `22°` azimuth / `25°` elevation. | `PerspectiveCamera.setViewOffset` shifts horizontally via `computeDrawerViewOffsetX` (`min(220, canvasWidth * 0.28)` for `>= 768px` viewports) so the selected node remains centered alongside the `440px` `NodeDrawer`. |

During flights, `computeFlightFogRange` smoothly brings scene fog nearer (`30..68` → `18..44` → `30..68`) while `GraphCanvas` triggers a `240ms` vignette pulse (or calm crossfade when `prefers-reduced-motion: reduce` is enabled).

### 3.3 Pin Markers & Anti-Overlap Layout (`pinLayout.ts` + `NodeMesh.tsx`)

- **LOD progression:** `getPinLodMode()` shows compact numeric **badges** at `overview`, **title chips** only on the active layer at `layer`, and a full detail **card** solely on `selectedNodeId` at `module`.
- **Hover affordance:** Hovering extends the pin's vertical leader line by `+12px` (`BASE_LEADER_HEIGHT_PX = 28`) and reveals the title chip.
- **Collision resolution:** `resolvePinLayout()` projects 3D anchor coordinates into screen space and resolves overlapping 2D bounding boxes by incrementally increasing `leaderHeightPx` in `34px` steps (`STAGGER_STEP_PX`)—tested across `6`, `10`, and `14` node paths.

### 3.4 Inline Vector Icon System (`client/src/icons/` + `shared/src/iconSlugs.ts`)

- `CURATED_ICON_SLUGS` exports `194` approved `simple-icons` identifiers across `8` categories (`language`, `framework`, `data`, `ml`, `design`, `devops`, `security`, `concept`).
- `TopicIcon` builds pure inline `<svg><path d="..." /></svg>` nodes (zero runtime CDN requests, zero `dangerouslySetInnerHTML`).
- Automatic fallback chain: `ICON_REGISTRY[slug]` → alias/keyword match (`resolveIconSlugFromText`) → `lucide-react` category icon (`Code2`, `Database`, `Brain`, `Palette`, `Server`, `Shield`, `BookOpen`) → deterministic FNV-hashed pastel/dark monogram badge.
- `resolveIconColor()` checks WCAG contrast ratio (`>= 3.0:1`) against `surfaceHex` (`#0e1015`, `#14171f`, `#1a1e28`, `#fcfbf9`, `#ffffff`) and automatically switches dark or overly bright brand colors to high-contrast monochrome/light ink.

### 3.5 Design System, Motion & Smooth Scrolling (`client/src/index.css` & `ui/`)

- **CSS Token Architecture:** Unified `--plpg-*` variables define the **Dark (Ink Slate)** (`opencode`: `#0e1015` canvas, `#14171f` surface, `#1a1e28` elevated, `#5b8def` accent, `#4bb583` success, `#d49a45` warning) and **Light (Warm Paper)** (`studio`: `#f6f5f2` canvas, `#fcfbf9` surface, `#ffffff` elevated, `#3b6fd8` accent, `#2e8b62` success, `#b87b28` warning) ramps with `8%` hairline borders.
- **Typography & Scroll Choreography:** `Inter` (`400`–`600`) handles UI prose and headings while `JetBrains Mono` renders tabular node IDs, layer tags (`L0–Ln`), and CLI trace output. `html` sets `scroll-behavior: smooth` and `scroll-padding-top: 84px` (disabled automatically under `prefers-reduced-motion: reduce`), paired with a `useScroll` + `useSpring` header progress line, `whileInView` section reveals, `layoutId` segmented pill transitions, and `cubic-bezier(0.22, 1, 0.36, 1)` ease-out timing across `NodeDrawer`, `ListView`, and `OnboardingForm`.

### 3.6 State Persistence & DAG Rules (`pathStore.ts` + `dagState.ts`)

- **Completion rule:** Nodes unlock automatically via `recomputeNodeStatuses()` only when **all** prerequisites have `status === "completed"`.
- **Quiz grading:** `1–2` questions require `100%`; `3+` questions require `Math.ceil(total * 0.66)` (e.g., `2/3`, `3/4`, `4/5`).
- **Remedial insertion rule:** `insertRemedialNode()` connects `newNode.prerequisites = [...target.prerequisites]`, sets `target.prerequisites = [newNode.id]`, locks `target`, sets `newNode.status = "available"`, and enforces `MAX_REMEDIAL_DEPTH_PER_ORIGINAL = 2` (checked via upstream/downstream graph traversal so failing a remedial node itself also respects the original node's cap).
- **Persistence boundary:** Zustand `persist` (`plpg-learning-path-store-v1`) stores strictly `savedPaths`, `activePathId`, and `quizAnswersByNode` (`${pathId}::${nodeId}` keys). UI loading flags, errors, and recalibration banners stay memory-only.
