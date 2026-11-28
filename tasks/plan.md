# Implementation Plan: Language Translator — Premium SaaS Dashboard Redesign + Full Backend Integration

## Overview

Redesign the existing React/Vite/TS + FastAPI + LibreTranslate/Argos Language Translator into a premium SaaS dashboard that closely follows `Downloads/reference.webp`, while fixing backend defects (missing history writer, unreachable stats, broken detect endpoint) and wiring all UI to real backend data. Stack is preserved: React 19 + Vite 8 + TS + Tailwind v4, FastAPI + SQLAlchemy/SQLite, LibreTranslate on :5000 via FastAPI on :8000.

## Skills applied (per standing instruction)

- **frontend-design** (mandatory) — read fully; two-pass design process (tokens → critique → build); reference image as primary direction; restraint/quality floor.
- **planning-and-task-breakdown** — this document + `tasks/todo.md`, vertical slices, checkpoints.
- **test-driven-development** — backend changes (history write, stats fix) get failing tests first.
- **systematic-debugging** — any bug found during verification follows the 4-phase process before fixes.
- **verify-and-stop** — final proof against acceptance conditions without scope expansion.

---

## Phase 0 findings (inspection summary)

### Reference image analysis
- Dark navy fixed sidebar (~260px): globe brand, blue pill active nav, muted nav items, bottom illustration with speech bubbles + italic tagline "Connect Beyond Language".
- Light lavender page background; white rounded cards (~16px radius), soft shadows, hairline borders.
- Header: "Engine Online" green dot (right), avatar "SU" + chevron.
- Hero: huge bold heading with second word in electric blue, subtitle, gradient pill label, dotted world-map graphic + A/文 swap illustration on the right.
- 4 stat cards with circular tinted icon badges (blue/green/purple/amber).
- Main grid: translation workspace (≈2/3) with From/To selects, swap circle between them, two text areas, center gradient Translate button; Supported Languages card (≈1/3) with flags + codes + "+N more".
- Bottom row: Quick Features (checkmark list) + Recent Translations (flag rows, direction arrows, relative timestamps, View All).

### Backend (reuse, don't rebuild)
- Endpoints exist: `GET /api/health`, `GET /api/languages`, `POST /api/translate` (accepts `q/source/target` aliases), `GET /api/history` (+ by-id, DELETE, clear), engine status endpoints.
- **Defects to fix:** (1) nothing ever inserts into `translations` → history always empty; (2) `GET /api/history/stats` shadowed by `/history/{id}` route order + missing `func` import → unreachable; (3) `POST /api/translate/detect` missing `httpx` import → silently returns "auto"; (4) `ensure_ready()` called on history routes (DB read shouldn't spawn engine).
- SQLite via SQLAlchemy already in place (`backend/data/app.db`), `Translation` model exists. CWD-relative DB path noted as risk.

### Frontend (reuse, fix root causes)
- **Root cause:** Tailwind v4 ignores `tailwind.config.cjs`; no `@theme`/CSS vars anywhere → all semantic classes (`bg-card`, `text-muted-foreground`, `bg-primary`) emit nothing. No fonts loaded. Fix belongs in `index.css` + `index.html`.
- Hash routing (2 routes); `#history` links dangle; no Dashboard/History/About pages; dead files: `App.css`, `EngineStatus.tsx`, unused `AppLayout` sidebar.
- Working reusable: `services/api.ts` (typed axios layer), `types/translation.ts`, zustand store w/ persist, `cn()`, lucide-react, vitest+RTL suite, Vite proxy `/api→:8000`.

---

## Design plan (frontend-design pass 1) and self-critique (pass 2)

### Tokens
- **Color:** `navy-900 #0A1430` (sidebar base, gradient to `#13244F`); `lavender-bg #EDF1FB` (page); `surface #FFFFFF`; `blue-600 #2563EB` (primary/active); `purple-600 #7C3AED` (gradient partner); `cyan-500 #06B6D4` (secondary highlight); `green-500 #22C55E` (engine online); `ink #0F172A` / `muted #64748B` / `border #E2E8F0`.
- **Type:** single family **Plus Jakarta Sans** (400/500/600/700/800) — geometric, friendly, close to the reference's bold grotesk without being the default Inter pick. Display uses 800 weight; body 400/500; stat numerals 800 with tabular figures. Line lengths < 80ch.
- **Layout:** fixed 260px sidebar + main column (max-w ~1280). Order: header → hero → stats(4) → workspace(2fr)+languages(1fr) → quick features(1fr)+recent(1.5fr). Mobile: sidebar → off-canvas drawer; grids stack.
- **Principles:** (1) reference-faithful, not reinvented; (2) data honesty — every number from backend, no fabricated stats; (3) one memorable moment (gradient Translate button + hero gradient word), everything else quiet; (4) restrained motion — hover/press states + one brief hero entrance, all behind `prefers-reduced-motion`.

### Critique vs brief/skill (what I checked and changed)
- Palette is brief-pinned (navy/blue/lavender) → not the cream/terracotta AI tell; fine.
- No numbered "01/02/03" markers (content isn't a sequence).
- No ALL-CAPS eyebrow labels except the brief-mandated gradient pill.
- Cards vary in size/hierarchy (hero card, stat cards, side panels) — not the identical-rounded-card kit; shadows are single subtle token, not repeated soft grey blobs.
- Avoided single-word italic/color accent in headline: gradient applies to the whole word "Translator" as brief mandates.
- Stat card 4 will show **real** history-backed translation count (or be omitted if unreliable) — never "100% Accurate".

---

## Architecture decisions

1. **Keep hash routing, extend to a route table** (`#dashboard #history #settings #about`) — no react-router dependency added (brief: don't change working deps unnecessarily).
2. **History written server-side** on successful `POST /api/translate` (single INSERT in existing SQLite) — automatic, no fake client-side records, no new endpoint needed for writes; keep existing GET/DELETE endpoints.
3. **Frontend gets all language/health data via FastAPI only** (existing `/api/languages`, `/api/health`) — never touches :5000.
4. **Swap enabled only when reverse pair is in the fetched `targets` data** — disable otherwise.
5. **Tailwind v4-native `@theme` in `index.css`** as single source of design tokens; delete dead styling files.
6. **One health-poll owner:** consolidate into the API service/store; delete orphaned `EngineStatus.tsx`.
7. **Settings persisted** via existing zustand `persist` (default langs, prefs) — no new storage mechanism.

## Task list

### Phase 1: Backend foundation (TDD)
- [ ] **Task 1:** History persistence — insert `Translation` row on successful translate; fix `/api/history/stats` (route order before `{id}` + import `func`); drop `ensure_ready()` from history routes. Failing tests first → green.
- [ ] **Task 2:** Fix `/api/translate/detect` (`httpx` import); add regression test.
- [ ] **Task 3:** Baseline run: full pytest suite + live smoke of `/api/health`, `/api/languages` against running engine.

**Checkpoint 1:** all backend tests pass; health/languages/translate verified live.

### Phase 2: Frontend foundation
- [ ] **Task 4:** Design tokens + fonts: `index.css` `@theme`/CSS vars, Google font link, `index.html` title/meta; remove dead `App.css`; verify semantic classes emit in build output.
- [ ] **Task 5:** API layer completion: typed history fetch/clear/delete, health shape, centralize base config; extend store to load history from backend; types for new payloads.
- [ ] **Task 6:** Shell: `Sidebar`, `Header` (real engine indicator from `/api/health`), `DashboardLayout`, route table for 4 pages; mobile off-canvas nav.

**Checkpoint 2:** `npm run build` clean; nav works across 4 routes; styled tokens visible.

### Phase 3: Dashboard vertical slice
- [ ] **Task 7:** Hero + StatsCards with real data (language count, engine status, technology label, history-backed activity).
- [ ] **Task 8:** TranslationWorkspace end-to-end: dynamic selectors, direction validation, guarded swap, translate w/ loading/error/duplicate prevention, copy/clear/counter, Ctrl+Enter, Unicode-safe.
- [ ] **Task 9:** SupportedLanguages (dynamic, View All expand, direction capability display) + QuickFeatures (offline claim only when engine healthy) + RecentTranslations (real rows, empty state, View All → History).

**Checkpoint 3:** real translation end-to-end on dashboard; 16-direction spot check passes.

### Phase 4: Remaining pages
- [ ] **Task 10:** History page: list, search, language filter, copy, clear-with-confirm, empty state.
- [ ] **Task 11:** Settings page: default source/target (persisted), text prefs; keep only working theme behavior (light-only unless dark tokens added).
- [ ] **Task 12:** About page: app/engine/technology description from real backend info.

**Checkpoint 4:** all 4 pages functional and consistent.

### Phase 5: Polish + full verification
- [ ] **Task 13:** Responsive pass (desktop/tablet/mobile), micro-interactions, `prefers-reduced-motion`, focus visibility, a11y labels.
- [ ] **Task 14:** Frontend quality gate: extend vitest suite, `tsc -b`, `oxlint`, `vite build` — all green.
- [ ] **Task 15:** Integration verification: start engine + backend + frontend; run the 16 required direction tests + Unicode tests (Hi/Ar/Fr/Es/It/De/Pt) against live API; capture results for final report.

**Checkpoint 5 (final):** all acceptance criteria met → report with skills-used section.

## Risks and mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| LibreTranslate engine not running / not spawnable (no `.env`, machine paths) | High — can't verify live | Check engine health first; if spawn fails, start via existing `start_engine.py`/known exe path; degrade gracefully in UI (Offline indicator) |
| Tailwind v4 token migration breaks existing utility usage | Med | Tokens map 1:1 to current semantic class names; verify via dist CSS grep + visual check |
| `ensure_ready()` removal from history changes behavior | Low | History is DB-only; add test proving no engine spawn needed |
| History DB path CWD-relative (two app.db copies) | Med | Run backend from `backend/` per README; note in report; don't migrate DB location mid-task |
| Swap for unsupported reverse direction | Med | Gate strictly on fetched `targets`; disable + tooltip otherwise |

## Open questions (approval gate)

1. **Dark theme:** reference is light-only and current dark toggle is broken (no dark tokens). Ship **light-only** and remove the non-functional toggle, or implement real dark tokens? (Default proposal: light-only, remove dead toggle.)
2. Plan approval overall — proceed to Phase 1?

## Verification commands

```powershell
# Backend tests
cd "C:\Users\Samarth upadhyay\Documents\Language-Translator\backend"; .\.venv\Scripts\pytest.exe -v
# Frontend gates
cd "C:\Users\Samarth upadhyay\Documents\Language-Translator\frontend"; npm run test; npx tsc -b; npm run lint; npm run build
# Run services
# Terminal 1 (engine if not running): python start_engine.py
# Terminal 2: cd backend; .\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
# Terminal 3: cd frontend; npm run dev
```
