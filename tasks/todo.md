# Tasks: Language Translator SaaS Redesign

## Phase 1: Backend foundation (TDD)
- [x] Task 1: History persistence (insert on translate) + fix /api/history/stats (route order, func import) + drop ensure_ready from history routes — failing tests first
- [x] Task 2: Fix /api/translate/detect httpx import + regression test
- [x] Task 3: Baseline pytest suite + live smoke (/api/health, /api/languages) — 56/56 passed incl. 16 live directions

### Checkpoint 1
- [x] All backend tests pass; live health/languages/translate verified

## Phase 2: Frontend foundation
- [x] Task 4: Design tokens (@theme in index.css), fonts, index.html meta; remove dead App.css/tailwind.config.cjs; verify classes emit
- [x] Task 5: API layer completion (history/stats/clear/delete endpoints, typed) + store uses apiService; handleTranslate refreshes backend history
- [x] Task 6: Sidebar + Header (real engine indicator) + DashboardLayout bootstrap + 4-route hash table + mobile off-canvas

### Checkpoint 2
- [x] vitest 8/8, tsc clean, oxlint clean, vite build clean; tokens emitting

## Phase 3: Dashboard vertical slice
- [x] Task 7: Hero + StatsCards (real backend data only)
- [x] Task 8: TranslationWorkspace end-to-end (dynamic langs, guarded swap, loading/error/copy/clear/counter, Unicode)
- [x] Task 9: SupportedLanguages + QuickFeatures + RecentTranslations (real history, empty state)

### Checkpoint 3
- [x] vitest/tsc/oxlint/build clean; dashboard wired to real backend data

## Phase 4: Remaining pages
- [x] Task 10: History page (search, filter, copy, clear-with-confirm)
- [x] Task 11: Settings page (persisted defaults, working prefs only)
- [x] Task 12: About page

### Checkpoint 4
- [x] vitest/tsc/oxlint/build clean; 4 pages functional

## Phase 5: Polish + verification
- [ ] Task 13: Responsive + micro-interactions + reduced-motion + focus/a11y
- [ ] Task 14: vitest + tsc + oxlint + vite build all green
- [ ] Task 15: Live integration: 16 direction tests + Unicode tests + final report

### Checkpoint 5 (final)
- [ ] All acceptance criteria met; report delivered (design/backend/frontend/testing/limitations + start commands)
