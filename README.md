# Language Translation Tool

A privacy-first, offline-capable neural machine translation application built with a **React 19 + TypeScript** frontend, a **FastAPI** backend, and a locally hosted **LibreTranslate (Argos Translate)** translation engine.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Supported Languages & Pairs](#supported-languages--pairs)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Quick Start (Windows)](#quick-start-windows)
- [Manual Setup & Installation](#manual-setup--installation)
- [Configuration (`.env`)](#configuration-env)
- [API Reference](#api-reference)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

Unlike cloud-hosted translation services that send user text to external servers, **Language Translation Tool** runs **100% locally** on your machine. It pairs a responsive web UI with a FastAPI orchestration layer and a local LibreTranslate / Argos Translate runtime.

- **Zero external data transmission:** All text stays on your workstation.
- **Dynamic model & language discovery:** Queries LibreTranslate `/languages` and filters supported directions against installed Argos Translate packages.
- **Process lifecycle management:** The FastAPI backend detects an already-running LibreTranslate instance or manages a local engine process.
- **Persistent history:** Stores and queries translation records in a local SQLite database (`backend/data/app.db`).

---

## Key Features

- **11 Languages / 16 Neural Translation Pairs:** Supports bidirectional translation between English and 6 major languages, plus `-> English` translation for Albanian, Arabic, Azerbaijani, and Basque.
- **Smart Language Selectors:**
  - Source dropdown lists all 11 discovered languages plus `Auto Detect`.
  - Target dropdown dynamically filters to valid target languages for the selected source.
  - Automatically resets the target language if the previous target is unsupported for a newly selected source.
  - Swap button is enabled only when the reverse direction is installed.
- **Arabic RTL Support:** Automatically switches the input/output text direction to `dir="rtl"` when Arabic (`ar`) is selected while keeping English output `dir="ltr"` and preserving full UTF-8 Unicode.
- **Interactive Workspace:**
  - Real-time engine health indicator (`connected` / `disconnected`).
  - Character counter with a `5,000`-character limit and threshold warning.
  - `Ctrl + Enter` keyboard shortcut to translate.
  - One-click clipboard copy and browser Web Speech API text-to-speech playback.
  - Light, Dark, and System appearance themes in Settings.

---

## Supported Languages & Pairs

The application dynamically discovers **11 languages** and **16 installed Argos Translate pairs**:

| Language | Code | Supported Directions | Text Direction |
| :--- | :---: | :--- | :---: |
| **English** | `en` | `en -> de, es, fr, hi, it, pt` | LTR |
| **German** | `de` | `de -> en` | LTR |
| **Spanish** | `es` | `es -> en` | LTR |
| **French** | `fr` | `fr -> en` | LTR |
| **Hindi** | `hi` | `hi -> en` | LTR |
| **Italian** | `it` | `it -> en` | LTR |
| **Portuguese** | `pt` | `pt -> en` | LTR |
| **Albanian** | `sq` | `sq -> en` | LTR |
| **Arabic** | `ar` | `ar -> en` | RTL |
| **Azerbaijani** | `az` | `az -> en` | LTR |
| **Basque** | `eu` | `eu -> en` | LTR |

> **Note:** Unsupported reverse directions (such as `en -> sq`, `en -> ar`, `en -> az`, or `en -> eu`) are excluded from the UI target dropdown and return HTTP `400` (`unsupported_language_pair`) from `POST /api/translate`.

---

## System Architecture

```text
+-----------------------------------+
|   React 19 + TypeScript (Vite)    |
|      http://localhost:5173        |
+-----------------+-----------------+
                  |  /api/* (Vite Proxy)
                  v
+-----------------------------------+
|     FastAPI Backend (Uvicorn)     |
|       http://127.0.0.1:8000       |
|  - LanguageService + ModelManager |
|  - TranslationService             |
|  - SQLite History (SQLAlchemy)    |
+--------+-----------------+--------+
         |                 |
         v                 v
+-----------------+  +--------------+
| LibreTranslate  |  |   SQLite DB  |
| + Argos Models  |  |  data/app.db |
| 127.0.0.1:5000  |  +--------------+
+-----------------+
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Zustand, Axios, Lucide React |
| **Frontend QA** | Vitest, React Testing Library, Oxlint |
| **Backend** | FastAPI, Uvicorn, Pydantic v2, Pydantic Settings, HTTPX, SQLAlchemy, Pytest |
| **Translation Engine** | LibreTranslate, Argos Translate |
| **Database** | SQLite (`backend/data/app.db`) |

---

## Repository Structure

```text
Language-Translator/
├── start_translation_app.bat          # Windows startup script
├── stop_translation_app.bat           # Windows shutdown script
├── README.md                          # Project documentation
│
├── backend/
│   ├── .env.example                   # Environment variable template
│   ├── pytest.ini                     # Pytest configuration
│   ├── requirements.txt               # Python dependencies
│   ├── data/                          # SQLite database & engine logs
│   ├── app/
│   │   ├── main.py                    # FastAPI app, lifespan & exception handlers
│   │   ├── config.py                  # Pydantic settings
│   │   ├── api/routes/                # health, engine, languages, translate, history
│   │   ├── core/                      # Custom exceptions & logging
│   │   ├── database/                  # SQLAlchemy connection & Translation model
│   │   ├── schemas/                   # Request/response schemas
│   │   ├── services/                  # EngineManager, LanguageService, TranslationService, ModelManager
│   │   └── utils/                     # Standard JSON response helpers
│   └── tests/                         # Unit, API, and real-engine integration tests
│
└── frontend/
    ├── package.json                   # Frontend dependencies & scripts
    ├── vite.config.ts                 # Vite config & /api proxy to 127.0.0.1:8000
    ├── vitest.config.ts               # Vitest test configuration
    └── src/
        ├── App.tsx                    # Root view router (#translator / #settings)
        ├── pages/                     # TranslatorPage, SettingsPage
        ├── components/                # Navbar, AppLayout, EngineStatus, LanguagePanel
        ├── hooks/                     # useLanguages, useTranslation
        ├── services/                  # api.ts (Axios client & error mapping)
        ├── store/                     # Zustand store (persisted language selection)
        ├── types/                     # TypeScript interfaces
        └── test/                      # store.test.ts, languages.test.ts
```

---

## Prerequisites

- **Python 3.10+** (with `venv`)
- **Node.js 18+** and **npm**
- **LibreTranslate** with installed **Argos Translate** language packages running on `http://127.0.0.1:5000` (or configured via `.env`)

---

## Quick Start (Windows)

Use the batch scripts in the project root:

```bat
:: Start backend and frontend
start_translation_app.bat

:: Stop application processes
stop_translation_app.bat
```

Once running, open `http://localhost:5173` in your browser.

---

## Manual Setup & Installation

### 1. Translation Engine

Ensure LibreTranslate is running on `http://127.0.0.1:5000` with the required Argos Translate models installed:

```bash
libretranslate --host 127.0.0.1 --port 5000
```

Verify available engine languages:

```bash
curl http://127.0.0.1:5000/languages
```

### 2. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Configuration (`.env`)

Create `backend/.env` from `backend/.env.example` and adjust as needed:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `APP_HOST` | `127.0.0.1` | FastAPI bind host |
| `APP_PORT` | `8000` | FastAPI bind port |
| `DEBUG` | `false` | Enable debug mode |
| `LIBRETRANSLATE_URL` | `http://127.0.0.1:5000` | Base URL of the LibreTranslate engine |
| `LIBRETRANSLATE_HOST` | `127.0.0.1` | Engine host |
| `LIBRETRANSLATE_PORT` | `5000` | Engine port |
| `LIBRETRANSLATE_PYTHON_EXECUTABLE` | — | Path to engine Python executable |
| `LIBRETRANSLATE_EXECUTABLE_PATH` | — | Path to `libretranslate.exe` |
| `LIBRETRANSLATE_INSTALL_DIR` | — | Path to the Translation-Engine directory |
| `ENGINE_STARTUP_TIMEOUT` | `60` | Seconds to wait for engine startup |
| `ENGINE_SHUTDOWN_TIMEOUT` | `15` | Seconds to wait for engine shutdown |
| `MAX_TRANSLATION_TEXT_LENGTH` | `5000` | Maximum characters per translation request |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins |
| `DATABASE_URL` | `sqlite:///./data/app.db` | SQLAlchemy database connection string |

---

## API Reference

All API endpoints are served under `/api` and return a standard envelope:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

### Health & Engine

- `GET /api/health` — Returns backend health, LibreTranslate connectivity, `available_languages_count`, and `supported_pairs_count`.
- `GET /api/engine/status` — Returns detailed engine process status.
- `GET /api/engine/health` — Returns `{ "healthy": true | false }`.

### Languages

- `GET /api/languages` — Dynamically fetches languages from LibreTranslate and filters `targets` against installed Argos packages.
- `GET /api/languages/pairs` — Lists all installed translation directions (e.g. `"sq -> en": { "installed": true }`).
- `GET /api/languages/refresh` — Refreshes cached model metadata.

### Translation & Detection

- `POST /api/translate`

Request:

```json
{
  "text": "Përshëndetje, si jeni?",
  "source_language": "sq",
  "target_language": "en"
}
```

Response (`200 OK`):

```json
{
  "success": true,
  "data": {
    "translatedText": "Hello, how are you?",
    "source": "sq",
    "target": "en",
    "original_text": "Përshëndetje, si jeni?",
    "translated_text": "Hello, how are you?",
    "source_language": "sq",
    "target_language": "en",
    "success": true
  },
  "error": null
}
```

- `POST /api/translate/detect` — Detects the language of `{ "text": "..." }`.

### History

- `GET /api/history` — Paginated translation history (`page`, `page_size`, `search`, `source_lang`, `target_lang`, `sort_by`, `sort_dir`).
- `GET /api/history/stats` — Total translations and per-language distribution.
- `GET /api/history/{translation_id}` — Fetch a single history record.
- `DELETE /api/history/{translation_id}` — Delete a single history record.
- `DELETE /api/history` — Clear all history records.

---

## Testing & Quality Assurance

### Backend Tests

```powershell
# Run full backend suite (real integration tests skip automatically if engine is offline)
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -q

# Run real end-to-end integration tests (requires LibreTranslate on 127.0.0.1:5000)
.\backend\.venv\Scripts\python.exe -m pytest backend\tests\test_integration_real.py -q
```

### Frontend Tests, Linting & Build

```powershell
cd frontend
npm test -- --run
npm run lint
npm run build
```

---

## Troubleshooting

- **Engine shows `disconnected`:** Verify LibreTranslate is running at `http://127.0.0.1:5000` (`curl http://127.0.0.1:5000/health`) and check `backend/data/engine_stderr.log`.
- **Missing language pairs:** Run `GET /api/languages/refresh` or verify `LIBRETRANSLATE_INSTALL_DIR` in `backend/.env` points to the environment containing the installed Argos Translate packages.
- **Port already in use (`5000`, `8000`, or `5173`):** Stop existing processes or update `APP_PORT` / `LIBRETRANSLATE_PORT` in `backend/.env`.
- **Audio playback unavailable:** Speech synthesis relies on the browser's `window.speechSynthesis` voices installed on your OS.

---

## License

This project is licensed under the MIT License.
