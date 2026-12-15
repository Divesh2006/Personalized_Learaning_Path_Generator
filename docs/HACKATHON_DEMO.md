# Hackathon Demo Guide (3–5 Minutes)

A repeatable runbook for presenting **Personalized Learning Path Generator (`plpg/`)** live to judges—with zero reliance on external internet or API quotas if fallback mode is active.

---

## Pre-Demo Checklist (30 Seconds Before Judging)

1. From the repository root, ensure the full stack is running:
   ```bash
   npm run dev
   ```
2. Confirm API health cleanly in another terminal (optional):
   ```bash
   curl -s http://localhost:3001/api/health
   ```
   - `geminiConfigured: true` runs live Gemini synthesis (`gemini-3.5-flash-lite`) + fallback safety net.
   - `geminiConfigured: false` runs **guaranteed offline fallback mode** (`source: "fallback"`) across all prompts and recalibrations.
3. Open **[http://localhost:5173](http://localhost:5173)** at desktop width (`1280px+` or `1440px`). If demonstrating from scratch, clear prior paths via **Clear local data** in the Studio HUD so the landing experience loads first.

---

## 4-Minute Live Demo Script

### Act 1 — Problem & Interactive Hero Preview (`0:00 – 0:50`)
- **Point out the core problem:** Linear course checklists trap learners—either boring them on topics they already know or blocking them when an upstream concept is missing.
- **Interact directly on the Landing Hero (`HeroDagStudio`):**
  - Switch camera angles (`3/4` → `Top` → `Side`) and toggle `3D preview` vs `Trace`.
  - Click an available node right inside the hero preview and test **Pass quiz** / **Miss quiz (remedial)** to show downstream unlocking and upstream remedial branching immediately, then switch between template cards (`Full-Stack Web Dev`, `Machine Learning`, `Distributed Systems`) showcasing real `layoutEngine` SVG mini-DAGs and curated `simple-icons` logos.

### Act 2 — Generate a Custom Learning Path (`0:50 – 1:40`)
- Click **Start building** or use a quick preset in **Generate a custom path**:
  - Highlight bounded validation (`Topic 0/100`, `Goal 0/200`, synced `Weekly hours` slider `1–60`, arrow-key `Level` radiogroup) and inline live icon recognition when typing technologies like `PyTorch`, `Kubernetes`, or `TypeScript`.
  - Submit **Generate learning path** (note that **Advanced** or **Research-oriented** paths such as *Transformers* or *Machine Learning* also trigger optional Semantic Scholar / OpenAlex key-paper enrichment on top-layer nodes).

### Act 3 — Guided 3D Camera Tour & Theme Switch (`1:40 – 2:30`)
- Inside the 3D Workspace:
  - Note the **Overview** camera framing, compact numbered pin badges, and clean curved prerequisite connectors.
  - Switch the HUD layer selector (`L0` → `L1` → `L2`) to show **LAYER** camera flights with mid-flight depth fog pulse and title chips appearing solely on the active layer.
  - Click a node to fly smoothly to **MODULE** view—highlighting how `PerspectiveCamera.setViewOffset` shifts the 3D target horizontally so the node stays centered next to the `440px` `NodeDrawer`, and show the node's inline **Key papers** (if advanced/research) and curated resources.
  - Toggle **OpenCode ↔ Studio** theme in the top bar and briefly toggle **3D Graph ↔ List View** to show keyboard-first accessibility and automatic WebGL fallback parity.

### Act 4 — Adaptive Quiz-Triggered Recalibration (`2:30 – 3:45`)
- **Show passing & unlocking:** Select an available module's checkpoint quiz in `NodeDrawer`, answer correctly, and submit → node turns emerald (`Completed`) and downstream dependent modules immediately unlock (`Available`).
- **Show failing & recalibration (the "aha" moment):** Pick an unlocked module, intentionally choose wrong quiz answers, and submit → explain how `POST /api/recalibrate` synthesizes a targeted remedial node upstream (`rem-...`), inserts it cleanly while preserving DAG acyclicity via Kahn's sort, re-locks the failed module until the remedial foundation is mastered, and caps remedial depth at `2` per original module.

### Act 5 — Safety, Architecture & Wrap (`3:45 – 4:15`)
- Summarize engineering guarantees:
  - Shared Zod contracts (`@plpg/shared`) prevent client/server drift.
  - Strict Kahn cycle checks, `http`/`https` URL enforcement, and zero runtime icon CDN fetches.
  - Built and unit-tested `100` automated Vitest tests across `shared`, `server`, and `client` (`npm run typecheck`, `npm run build`), plus an in-memory `.pdf`/`.docx`/`.txt`/`.md` syllabus parser (`POST /api/syllabus/parse`).

---

## Troubleshooting During Demo

| Symptom | Fast Fix |
| :--- | :--- |
| `"Cannot reach API server ... port 3001"` / `"Failed to fetch"` | Ensure you ran `npm run dev` from the **repository root** (not inside `client/`) so Express runs on `:3001`. |
| WebGL context disabled in a VM or headless projector | `GraphCanvas` automatically swaps to `ListView` via `CanvasErrorBoundary` with full quiz & recalibration parity. |
| Want to reset demo state cleanly | Click **Clear local data** in `StudioHud` and confirm to wipe `localStorage` (`plpg-learning-path-store-v1`). |
