# Personalized Learning Path Generator (`plpg/`)

Turn any technical topic, skill level, target goal, and weekly time budget into an **interactive, prerequisite-ordered 3D Directed Acyclic Graph (DAG)** with checkpoint quizzes, adaptive AI remedial branching, and dual **Dark (Ink Slate) / Light (Warm Paper)** themes.

Built as a full-stack TypeScript monorepo (`@plpg/shared`, `@plpg/server`, `@plpg/client`) engineered for live hackathon demos—pairing live Gemini synthesis with deterministic graph validation and zero-downtime offline fallbacks.

---

## Documentation Index

- **[Buildathon 2026 Submission PDF](./docs/Personalized_Learning_Path_Generator_Documentation.pdf)** — Complete 12-section jury documentation PDF (Overview, Problem, Solution, Architecture, Stack, Methodology, AI/ML Details, Datasets, API Integrations, Screenshots, Challenges, Future Enhancements).
- **[System Architecture](./docs/ARCHITECTURE.md)** — Monorepo layout, 3D layered DAG geometry, 3-level camera rig, pin LOD stagger math, icon registry, and Zustand persistence.
- **[API Reference](./docs/API_REFERENCE.md)** — Detailed contracts, validation limits, rate limits, error formats, and `curl` examples for all backend endpoints.
- **[Security & Privacy](./docs/SECURITY_AND_PRIVACY.md)** — Prompt-injection trust boundaries, URL/file validation rules, Helmet/CORS policies, in-memory upload scrubbing, and `localStorage` data boundaries.
- **[Hackathon Demo Guide](./docs/HACKATHON_DEMO.md)** — Timed 3–5 minute live demo runbook, key talking points, and offline fallback verification.

---

## Screenshots

| Landing Hero & 3D Preview | Interactive Template Catalog |
| :---: | :---: |
| ![Landing Hero & HeroDagStudio](./docs/screenshots/01-landing-hero.png) | ![Interactive Templates Catalog](./docs/screenshots/02-landing-templates-catalog.png) |

| Custom Path Builder | 3D Workspace (Dark Ink Slate Overview) |
| :---: | :---: |
| ![Custom Path Builder](./docs/screenshots/03-custom-path-builder.png) | ![3D Workspace Overview](./docs/screenshots/04-workspace-3d-overview-opencode.png) |

| Module Drawer & Checkpoint Quiz | Adaptive Remedial Recalibration |
| :---: | :---: |
| ![Module Inspection & Quiz Drawer](./docs/screenshots/05-workspace-module-drawer.png) | ![Adaptive Remedial Node Insertion](./docs/screenshots/06-workspace-remedial-recalibration.png) |

| Warm Paper Light Theme (Layer Framing) |
| :---: |
| ![Warm Paper Light Theme Workspace](./docs/screenshots/07-workspace-studio-light.png) |

---

## Why This Exists

Traditional tutorials and video playlists force every learner down a flat, linear checklist—even when concepts branch in parallel or a learner lacks an upstream prerequisite.

**Personalized Learning Path Generator** replaces linear lists with a verifiable **Directed Acyclic Graph**:
1. **Prerequisite discipline:** Modules cannot be marked complete out of order. Passing a checkpoint quiz unlocks all downstream dependents whose prerequisites are now satisfied.
2. **Spatial comprehension:** Learners explore their curriculum from three distinct camera elevations—full-graph **Overview**, focused **Layer** slices, and drawer-offset **Module** inspection—or switch seamlessly to a keyboard-accessible **List View**.
3. **Adaptive recalibration:** Failing a checkpoint quiz does not stall the learner or discard the graph. The backend synthesizes one targeted remedial module, inserts it cleanly upstream of the failed node while preserving acyclicity (up to depth `2` per original module), and re-locks the failed module until the gap is mastered.
4. **Demo-proof reliability:** Missing API keys, rate limits (`429`), network interruptions, or malformed LLM outputs never break the experience—every endpoint gracefully falls back to validated domain curricula and deterministic remediation.

---

## Core Implemented Capabilities

| Capability | Details |
| :--- | :--- |
| **Interactive Hero & Template Catalog** | Landing view (`LandingPage`) with a 3D-projected hero preview (`HeroDagStudio` supporting smooth `requestAnimationFrame` transitions between `3/4`, `Top`, and `Side` camera poses plus `3D preview`/`Trace` toggle), `6` curated domain templates (`Full-Stack Web Dev`, `Machine Learning`, `UI/UX Engineering`, `Distributed Systems`, `Cloud & Kubernetes`, `Transformers & LLMs`), SVG mini-DAG silhouettes, smooth scrolling with a hairline scroll-progress bar, `Inter` + `JetBrains Mono` typography, and accessible `CustomPathForm` validation. |
| **Strict DAG Validation** | Every generated or recalibrated graph passes shared Zod schemas, `http://`/`https://` URL checks, quiz option bounds checks, unique-ID verification, self-reference blocking, and **Kahn's topological sort** (`detectGraphCycle`). |
| **3-Level Camera Tour & Pin LOD** | Guided transitions between `overview`, `layer`, and `module` views (`1100ms` cubic-eased flights, mid-flight arc on overview ↔ layer, dynamic depth fog pulse, `240ms` vignette pulse with `prefers-reduced-motion` crossfade, and `440px` drawer compensation). Floating pin markers scale from compact `badge` (`overview`) → `chip` (`layer`) → `card` (`module`) with bounding-box overlap detection and automatic vertical staggering. |
| **Dual Subtle Themes & WebGL Fallback** | Switch live between **Dark** (Ink Slate: `#0e1015` canvas / `#14171f` surface, default) and **Light** (Warm Paper: `#f6f5f2` canvas / `#fcfbf9` surface) with `8%` hairline borders, muted semantic accents (`#5b8def`/`#3b6fd8` cobalt, `#4bb583`/`#2e8b62` sage, `#d49a45`/`#b87b28` ochre), and Framer Motion `layoutId` / ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`) transitions. If WebGL fails to initialize, `CanvasErrorBoundary` renders the interactive topological `ListView` automatically. |
| **194 Curated Inline Vector Logos** | Single shared allowlist (`shared/src/iconSlugs.ts`) of `194` `simple-icons` slugs across `8` categories (`language`, `framework`, `data`, `ml`, `design`, `devops`, `security`, `concept`). Rendered strictly as tree-shaken inline `<svg>` paths with WCAG `3.0:1` surface contrast adaptation, keyword/alias resolution, `lucide-react` category fallback, and hashed monogram badges—zero runtime CDN fetches. |
| **Optional Key Papers Enrichment** | For `advanced` paths or research-oriented `intermediate` topics (e.g., Machine Learning, Transformers, Distributed Systems, Cryptography, Compilers), `papersService` enriches up to `3` top-layer non-remedial modules with up to `3` HTTPS papers from the **Semantic Scholar Graph API** (with automatic **OpenAlex** fallback), `4s` timeout, `24h` in-memory cache, and silent skip on errors. Never attaches papers to `beginner` paths. |
| **Zero-Backend Storage & Persistence** | Saved paths, active selection, and quiz answers persist exclusively in browser `localStorage` (`plpg-learning-path-store-v1` via Zustand `partialize`), plus theme preference (`plpg-ui-theme-v1`). Transient loading/error states are never persisted. |
| **Additional Backend Modules (Built & Tested)** | Includes **`POST /api/syllabus/parse`** (in-memory PDF/DOCX/TXT/MD syllabus extractor via `unpdf`, `mammoth`, and Gemini inline PDF fallback; UI button currently marked `"Coming soon"` in `CustomPathForm`) and **`researchService.ts`** (standalone Google Search-grounded research synthesizer with `sourcePolicy.ts` domain curation and `8,000`-char injection sanitization, unit-tested and ready to wire into `curriculumService`). |

---

## System Architecture

```mermaid
flowchart LR
    User["Learner Browser<br/>React 19 + R3F + Drei + Zustand"] -->|"1. Form / Preset (JSON)"| Proxy["Vite Dev Proxy<br/>/api -> 127.0.0.1:3001"]
    Proxy --> Express["Express API + Helmet + CORS + Rate Limiters"]

    Express -->|"/api/generate"| Curr["CurriculumService"]
    Express -->|"/api/recalibrate"| Curr
    Express -->|"/api/syllabus/parse"| Syl["SyllabusParseService<br/>(Multer RAM -> unpdf / mammoth / Gemini PDF)"]

    Curr -->|"GEMINI_API_KEY present<br/>(JSON mode, 9s timeout, 1 retry)"| Gemini["@google/genai<br/>gemini-3.5-flash-lite"]
    Curr -->|"Missing key / Timeout / 429 / Invalid"| Fallback["3 Curated Fallback DAGs<br/>& Deterministic Remedial Builder"]

    Curr -->|"Advanced / Research Topics"| Papers["PapersService<br/>Semantic Scholar -> OpenAlex Fallback"]
    Gemini --> Val["Validators<br/>Zod + URL Check + Kahn DAG Sort"]
    Fallback --> Val
    Papers --> Val
    Val -->|"source: live | fallback"| User

    User <-->|"Persist savedPaths, activePathId,<br/>quizAnswersByNode"| LS[("localStorage")]
```

### Adaptive Quiz-Triggered Recalibration Flow

```mermaid
sequenceDiagram
    actor Learner
    participant Drawer as NodeDrawer + Store
    participant DAG as dagState.ts
    participant API as POST /api/recalibrate
    participant Validator as Kahn DAG Validator

    Learner->>Drawer: Submits checkpoint quiz answers
    Drawer->>DAG: evaluateQuizAttempt(node, answers)
    alt Passed (>= 66% for 3+ Qs, 100% for 1-2 Qs)
        DAG-->>Drawer: markNodeCompletedAndPropagate()
        Drawer-->>Learner: Node turns emerald; unlocked dependents turn active
    else Failed checkpoint
        DAG-->>Drawer: canInsertRemedialNode() (depth < 2?)
        Drawer->>API: Send pathId, failedNodeId, failedQuestion, currentNodes
        API->>Validator: Validate newNode + simulate insertion (no cycles)
        Validator-->>Drawer: RecalibrateResponse (live or fallback)
        Drawer->>DAG: newNode inherits target prereqs; target requires newNode
        DAG-->>Learner: Target re-locked; amber remedial node unlocked upstream
    end
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Monorepo & Tooling** | npm workspaces (`shared`, `server`, `client`), TypeScript `^5.8.2`, Concurrently `^9.1.2`, Vitest `^5.1.2` |
| **Shared Contracts** | Zod `^4.6.7`, shared curated `194`-slug Simple Icons allowlist (`@plpg/shared/iconSlugs`) |
| **Frontend** | React `^19.1.0`, Vite `^6.2.0`, Tailwind CSS `^4.0.9`, Three.js `^0.175.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`, Zustand `^5.0.3`, Framer Motion `^12.4.7`, `lucide-react` `^0.475.0`, `simple-icons` `^16.41.0` |
| **Backend** | Node.js, Express `^4.21.2`, `@google/genai` `^3.9.0`, Helmet `^8.1.0`, CORS `^2.8.5`, `express-rate-limit` `^7.5.0`, `dotenv` `^16.4.7`, `multer` `^2.5.0`, `unpdf` `^3.1.0`, `mammoth` `^1.13.1`, Supertest `^7.0.0`, `tsx` `^4.19.3` |

---

## Quick Start

### Prerequisites

- **Node.js** 20+ (LTS recommended) and **npm** 10+
- *(Optional)* A **Google Gemini API key** — the full app and demo work **without an API key** using curated domain fallbacks.

### 1. Install Dependencies

```bash
git clone https://github.com/Divesh2006/Personalized_Learaning_Path_Generator.git
cd "Personalized Learning Path Generator"
npm install
```

*(Rename or match the local folder name produced by `git clone` if it uses underscores: `cd Personalized_Learaning_Path_Generator`.)*

### 2. Configure Environment (Optional for Fallback Mode)

```bash
cp .env.example .env
```

Edit `.env` to add `GEMINI_API_KEY` if you want live AI syllabus generation and AI-authored remedial modules. Leaving `GEMINI_API_KEY` empty cleanly enables deterministic fallback mode.

### 3. Run the Full Application

Start the `@plpg/shared` watcher, Express API server (`:3001`), and Vite dev server (`:5173`) together from the repository root:

```bash
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

> **Important:** Always launch the app with `npm run dev` from the repository root (not client-only Vite) so `/api/*` requests proxy cleanly to `http://127.0.0.1:3001`.

### Production Build & Run

```bash
npm run build
npm run start --workspace=server
```

*(The production server serves the JSON API on `PORT` `3001`; serve `client/dist` via any static host or reverse proxy configured to allow `CLIENT_ORIGIN`.)*

---

## Environment Variables

All environment variables are server-side only (never prefix secrets with `VITE_`). Values are loaded in priority order from `server/.env.local`, then root `.env.local`, then root `.env`.

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3001` | Port for the Express API server. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Comma-separated CORS origin allowlist (`*` is ignored and rejected). |
| `GEMINI_API_KEY` | *(unset)* | Optional Google Gemini API key. When omitted or quota-exhausted, endpoints fall back cleanly without failing requests. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Override Gemini model used for generation, recalibration, and syllabus parsing. |
| `GEMINI_RESEARCH_MODEL` | `GEMINI_MODEL` / `gemini-3.5-flash-lite` | Model override used by `researchService.ts` for Google Search grounding. |
| `SEMANTIC_SCHOLAR_API_KEY` | *(unset)* | Optional API key sent as `x-api-key` for higher Semantic Scholar Graph API rate limits during paper enrichment. |
| `OPENALEX_MAILTO` | *(unset)* | Optional contact email included in OpenAlex API queries (`mailto`) for the polite pool when Semantic Scholar falls back. |

---

## API Overview

See **[docs/API_REFERENCE.md](./docs/API_REFERENCE.md)** for full request/response schemas, headers, and `curl` examples.

| Method & Path | Rate Limit | Body Cap | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | — | — | Returns server status (`"ok"`), UTC timestamp, version (`1.0.0`), and `geminiConfigured` boolean (never exposes the key). |
| `POST /api/generate` | `10` req / `15m` per IP | `16kb` | Generates a validated 6–14 node `LearningPath` DAG + `source` (`"live"` \| `"fallback"`), with optional Semantic Scholar/OpenAlex key papers on advanced/research topics. |
| `POST /api/recalibrate` | `30` req / `15m` per IP | `16kb` | Generates one targeted upstream remedial node for a failed quiz, validates DAG acyclicity against `currentNodes`, and returns updated prerequisites + `source`. |
| `POST /api/syllabus/parse` | `5` req / `15m` per IP | `5MB` (`multer` RAM) | Extracts ordered units & exam milestones from `.pdf`, `.docx`, `.txt`, or `.md` uploads using magic-byte verification and zero disk persistence. |

---

## Repository Structure

```text
.
├── .env.example
├── package.json                       # npm workspaces + root dev/build/typecheck/test scripts
├── docs/                              # Architecture, API reference, security & privacy, demo guide
├── shared/
│   └── src/
│       ├── index.ts                   # Canonical Zod schemas & TS types (LearningPath, Paper, Syllabus...)
│       ├── iconSlugs.ts               # Curated 194-slug Simple Icons allowlist & resolver
│       └── __tests__/schemas.test.ts
├── server/
│   └── src/
│       ├── app.ts                     # Express app, Helmet CSP, CORS allowlist, rate limiters
│       ├── index.ts                   # Env loader (.env.local / .env) & HTTP listener
│       ├── config/sourcePolicy.ts     # Domain denylist/allowlist for grounded search curation
│       ├── data/fallbackPaths.ts      # 3 validated fallback curricula (10, 10, and 9 modules)
│       ├── prompts/syllabus.ts        # Prompt templates, XML trust tags & Gemini responseSchemas
│       ├── routes/                    # generate.ts, recalibrate.ts, syllabus.ts
│       ├── schemas/index.ts           # Re-exports @plpg/shared
│       ├── services/
│       │   ├── curriculumService.ts   # Gemini JSON synthesis, 1 retry, keyword fallback, icon enrichment
│       │   ├── papersService.ts       # Semantic Scholar + OpenAlex paper enrichment (4s timeout, 24h cache)
│       │   ├── researchService.ts     # Standalone Google Search grounding + injection sanitization
│       │   ├── syllabusParseService.ts# In-memory PDF/DOCX/TXT/MD parser + Gemini PDF fallback
│       │   └── validators.ts          # Kahn DAG cycle detector, URL checks, quiz & recalibration rules
│       └── __tests__/                 # 8 Vitest suites (52 tests via supertest & mocked providers)
└── client/
    ├── vite.config.ts                 # Shared workspace aliases, vendor chunking, /api -> 127.0.0.1:3001 proxy
    └── src/
        ├── App.tsx                    # Workspace shell, Dark/Light theme switcher, WebGL fallback boundary
        ├── api/client.ts              # Fetch wrappers with 350ms transient retry & Zod validation
        ├── data/presets.ts            # 6 curated landing templates & topological preview DAGs
        ├── icons/                     # Tree-shaken Simple Icons SVG registry, WCAG contrast & monograms
        ├── scene/                     # GraphCanvas, NodeMesh, CameraRig, tourLevels, pinLayout, themePalette
        ├── store/pathStore.ts         # Zustand persist store (savedPaths, activePathId, quizAnswersByNode)
        ├── ui/                        # LandingPage, HeroDagStudio, CustomPathForm, StudioHud, NodeDrawer, ListView, OnboardingForm
        ├── utils/                     # layoutEngine.ts (3D layered DAG layout) & dagState.ts (unlock/remedial rules)
        └── __tests__/                 # 11 Vitest suites (43 tests)
```

---

## Testing & Quality Checks

All workspaces include type-checking and automated Vitest suites:

```bash
# Type-check shared, server, and client
npm run typecheck

# Build all workspaces
npm run build

# Run tests individually per workspace
npm run test --workspace=shared
npm run test --workspace=server
npm run test --workspace=client
```

Latest verified suite coverage in this repository:
- **`@plpg/shared`:** `1` test file, `5` tests (control-char stripping, request/path bounds, Paper HTTPS validation, icon allowlist sanitization & alias resolution).
- **`@plpg/server`:** `8` test files, `52` tests (health/CORS/16kb limits, fallback DAG validation, Kahn cycle rejection, Gemini retry + 429/timeout fallback, Semantic Scholar/OpenAlex mocking, grounded search curation, syllabus magic-byte/5MB/prompt-injection hardening).
- **`@plpg/client`:** `11` test files, `43` tests (3D layout separation, camera tour poses & drawer offset, pin anti-overlap stagger across 6/10/14 nodes, DAG unlock & depth-2 remedial rules, store persistence, API retry behavior, inline icons & WCAG contrast, LandingPage & StudioHud UI).
