# 🌐 Language Translation Tool

An enterprise-grade, privacy-first, offline-capable neural language translation platform. Built with a reactive **React 19 + TypeScript** frontend, a high-throughput **FastAPI** orchestration backend, and a locally hosted **LibreTranslate (Argos Translate)** neural machine translation engine.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Repository Structure](#-repository-structure)
- [Prerequisites](#-prerequisites)
- [Quick Start (One-Click)](#-quick-start-one-click)
- [Manual Setup & Installation](#-manual-setup--installation)
  - [1. Backend Setup](#1-backend-setup)
  - [2. Translation Engine Setup](#2-translation-engine-setup)
  - [3. Frontend Setup](#3-frontend-setup)
- [Configuration (.env)](#-configuration-env)
- [API Reference](#-api-reference)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Troubleshooting & FAQ](#-troubleshooting--faq)
- [License](#-license)

---

## 🔍 Overview

Unlike cloud-dependent translation services that transmit sensitive user data across third-party servers, the **Language Translation Tool** operates **100% locally**. It bridges a modern web user interface with an autonomous local machine translation runtime, ensuring zero data leakage, sub-second latency for cached pairs, and complete offline capability.

### Why this architecture?
- **Zero Cloud Exposure:** All text remains on your local machine.
- **Engine Process Supervision:** The FastAPI backend dynamically inspects, boots, monitors, and cleanly shuts down the underlying translation engine.
- **Persistent History & Analytics:** Tracks and indexes translation operations in a local SQLite database with full-text search and pagination.
- **Seamless Developer Experience:** Includes one-click launch scripts and automated process lifecycle controls.

---

## ✨ Key Features

- **🛡️ 100% Local & Privacy-Preserving:** Translations occur directly on your workstation without transmitting data externally.
- **🧠 Automated Language Detection & Model Matching:** Supports `auto` detection, automatic language pair validation, and bidirectional language swapping.
- **⚡ Reactive User Experience:**
  - Real-time engine health indicator badge (Healthy / Offline / Starting).
  - Character counter with limit warnings (up to 5,000 characters).
  - One-click clipboard copy with visual feedback.
  - Native Text-to-Speech (TTS) integration using the Web Speech API.
  - Dynamic Dark / Light / System appearance mode.
- **📊 Translation History & Stats:**
  - Persistent SQLite history with millisecond timestamps and character tracking.
  - Paginated queries, search filtering, language distribution analytics, and deletion management.
- **⚙️ Resilient Process Lifecycle Management:**
  - Automatic port and process conflict detection.
  - Targeted process termination scripts that protect unrelated system processes.

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   Client Browser (UI)                       │
│    React 19 • Vite • Tailwind CSS • Zustand • Lucide        │
└──────────────────────────────┬──────────────────────────────┘
                               │  REST API (HTTP / JSON)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 Backend Server (Port 8000)                  │
│       FastAPI • Uvicorn • Pydantic v2 • SQLAlchemy 2.0      │
│  ┌───────────────────────┐       ┌───────────────────────┐  │
│  │   Engine Supervisor   │       │   History & Storage   │  │
│  │  (Process Management) │       │   (SQLite: app.db)    │  │
│  └───────────┬───────────┘       └───────────────────────┘  │
└──────────────┼──────────────────────────────────────────────┘
               │  Local Proxy (HTTP / Port 5000)
               ▼
┌─────────────────────────────────────────────────────────────┐
│            Local Neural Translation Engine                  │
│       LibreTranslate Runtime • Argos Translate Models       │
└─────────────────────────────────────────────────────────────┘
```

---

## 💻 Tech Stack

### Frontend
- **Framework:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **State Management:** [Zustand](https://github.com/pmndrs/zustand)
- **Icons:** [Lucide React](https://lucide.dev/)
- **HTTP Client:** [Axios](https://axios-http.com/)
- **Testing:** [Vitest](https://vitest.dev/) + [React Testing Library](https://testing-library.com/) + [jsdom](https://github.com/jsdom/jsdom)
- **Linter:** [Oxlint](https://oxc.rs/)

### Backend
- **Framework:** [FastAPI](https://fastapi.tiangolo.com/)
- **ASGI Server:** [Uvicorn](https://www.uvicorn.org/)
- **Validation & Settings:** [Pydantic v2](https://docs.pydantic.dev/) + [Pydantic-Settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)
- **Database ORM:** [SQLAlchemy 2.0](https://www.sqlalchemy.org/) (SQLite)
- **Async HTTP:** [HTTPX](https://www.python-httpx.org/)
- **Testing:** [Pytest](https://pytest.org/) + [pytest-asyncio](https://pytest-asyncio.readthedocs.io/)

### Engine
- **Engine Core:** [LibreTranslate](https://libretranslate.com/) powered by [Argos Translate](https://www.argosopentech.com/) offline neural models.

---

## 📁 Repository Structure

```text
Language-Translator/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── engine.py          # Engine health and runtime status endpoints
│   │   │       ├── health.py          # API gateway health check
│   │   │       ├── history.py         # Translation history CRUD & distribution stats
│   │   │       ├── languages.py       # Available language catalog & pair discovery
│   │   │       └── translate.py       # Translation execution & validation
│   │   ├── core/
│   │   │   ├── exceptions.py      # Custom domain exceptions
│   │   │   └── logging.py         # Structured logging configuration
│   │   ├── database/
│   │   │   ├── connection.py      # SQLAlchemy engine and session factory
│   │   │   └── models.py          # Translation table model
│   │   ├── schemas/
│   │   │   ├── language.py        # Language request/response schemas
│   │   │   └── translation.py     # Translation schemas
│   │   ├── services/
│   │   │   ├── engine_manager.py      # Process supervisor for LibreTranslate
│   │   │   ├── language_service.py    # Language catalog & pair verification
│   │   │   ├── translation_service.py # Engine communication service
│   │   │   └── translation/           # Model manager & package resolution
│   │   ├── utils/
│   │   │   └── response.py        # Standardized API response formatters
│   │   ├── config.py              # Pydantic environment configuration
│   │   └── main.py                # FastAPI initialization & lifecycle hooks
│   ├── data/
│   │   └── app.db                 # SQLite database storage
│   ├── tests/                     # Unit and integration test suites
│   ├── .env.example               # Environment variable template
│   ├── pytest.ini                 # Pytest test configuration
│   └── requirements.txt           # Python dependency manifest
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/            # EngineStatus badges, widgets
│   │   │   ├── layout/            # Navbar, AppLayout wrappers
│   │   │   └── translator/        # Language selectors, panels, textarea controls
│   │   ├── hooks/                 # Custom React hooks (useTranslation, useLanguages)
│   │   ├── pages/
│   │   │   ├── TranslatorPage.tsx # Core translation interface
│   │   │   └── SettingsPage.tsx   # Preferences & system configuration
│   │   ├── store/
│   │   │   └── appStore.ts        # Zustand global state store
│   │   ├── types/                 # TypeScript interfaces and contracts
│   │   ├── App.tsx                # Hash-router application root
│   │   └── main.tsx               # Entry point
│   ├── package.json               # Frontend dependencies & scripts
│   ├── tailwind.config.js         # Tailwind configuration
│   └── vite.config.ts             # Vite bundler configuration
├── start_translation_app.bat      # One-click Windows application launcher
├── stop_translation_app.bat       # Safe one-click shutdown script
├── start_engine.py                # Standalone engine startup helper
└── README.md                      # Project documentation
```

---

## 📋 Prerequisites

Ensure your host machine meets the following requirements:

1. **Operating System:** Windows 10/11, macOS, or Linux.
2. **Python:** `3.10` or higher (`3.12` recommended).
3. **Node.js:** `18.x` or higher (`20.x+` recommended) along with `npm` or `pnpm`.
4. **LibreTranslate (Local Engine):** Installed either as a Python virtual environment binary, system CLI, or Docker container.

---

## 🚀 Quick Start (One-Click)

On Windows, you can start the entire platform with a single click:

### 1. Launch Application
Double-click `start_translation_app.bat` or run:
```cmd
start_translation_app.bat
```
This script will:
1. Verify the Python virtual environment and engine paths.
2. Start the FastAPI backend on `http://127.0.0.1:8000`.
3. Wait for the `/api/health` endpoint to return `200 OK`.
4. Start the Vite development frontend server on `http://localhost:5173`.
5. Automatically open the application in your default web browser.

### 2. Stop Application
To safely terminate all application processes, double-click `stop_translation_app.bat` or execute:
```cmd
stop_translation_app.bat
```
*Note: This shutdown script inspects process ownership to avoid killing any unrelated processes.*

---

## 🛠️ Manual Setup & Installation

If you prefer running services independently or are developing on macOS/Linux:

### 1. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create a virtual environment
python -m venv .venv

# Activate the virtual environment
# Windows (cmd/PowerShell):
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create your .env file
copy .env.example .env   # Windows
cp .env.example .env     # Linux/macOS

# Run the FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The backend will be accessible at:
- **API Base:** `http://127.0.0.1:8000`
- **Interactive Swagger Docs:** `http://127.0.0.1:8000/docs`
- **ReDoc Documentation:** `http://127.0.0.1:8000/redoc`

---

### 2. Translation Engine Setup

The platform connects to a LibreTranslate instance listening at `http://127.0.0.1:5000`.

To install and run LibreTranslate locally:
```bash
# Install libretranslate in its own environment
pip install libretranslate

# Start the translation engine
libretranslate --host 127.0.0.1 --port 5000
```
> **Tip:** You can also run LibreTranslate via Docker:
> ```bash
> docker run -ti --rm -p 5000:5000 libretranslate/libretranslate
> ```

---

### 3. Frontend Setup

```bash
# Navigate to the frontend directory
cd frontend

# Install package dependencies
npm install

# Start the Vite development server
npm run dev
```

The frontend will be available at:
- `http://localhost:5173`

---

## ⚙️ Configuration (.env)

The backend is configured via environment variables. Create a `.env` file in the `backend/` directory based on `.env.example`:

| Variable | Default Value | Description |
|---|---|---|
| `APP_HOST` | `127.0.0.1` | Host address for FastAPI backend |
| `APP_PORT` | `8000` | Port for FastAPI backend |
| `DEBUG` | `false` | Enable/disable debug and verbose logging |
| `LIBRETRANSLATE_URL` | `http://127.0.0.1:5000` | URL of the local LibreTranslate engine |
| `LIBRETRANSLATE_HOST` | `127.0.0.1` | Engine host for managed process supervisor |
| `LIBRETRANSLATE_PORT` | `5000` | Engine port for managed process supervisor |
| `LIBRETRANSLATE_EXECUTABLE_PATH` | *Optional* | Absolute path to `libretranslate.exe` |
| `LIBRETRANSLATE_INSTALL_DIR` | *Optional* | Working directory of engine runtime |
| `ENGINE_STARTUP_TIMEOUT` | `60` | Maximum seconds to wait for engine readiness |
| `ENGINE_SHUTDOWN_TIMEOUT` | `15` | Maximum seconds for graceful engine shutdown |
| `MAX_TRANSLATION_TEXT_LENGTH` | `5000` | Maximum allowable character count per request |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Comma-separated list of allowed origins |
| `DATABASE_URL` | `sqlite:///./data/app.db` | SQLAlchemy database connection URI |

---

## 📡 API Reference

All successful responses adhere to the standard JSON payload structure:
```json
{
  "success": true,
  "data": { ... }
}
```

### 1. Health & Engine Diagnostics

#### `GET /api/health`
Checks the availability of the FastAPI service.
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "version": "1.0.0"
  }
}
```

#### `GET /api/engine/status`
Returns real-time status of the translation engine.
```json
{
  "success": true,
  "data": {
    "running": true,
    "healthy": true,
    "owned": true,
    "url": "http://127.0.0.1:5000"
  }
}
```

---

### 2. Language Discovery

#### `GET /api/languages`
Lists all installed and available languages.
```json
{
  "success": true,
  "data": {
    "languages": [
      { "code": "en", "name": "English" },
      { "code": "es", "name": "Spanish" },
      { "code": "fr", "name": "French" },
      { "code": "de", "name": "German" }
    ]
  }
}
```

#### `GET /api/languages/pairs`
Lists supported language conversion directions (e.g., `en -> es`).

---

### 3. Translation Execution

#### `POST /api/translate`
Submits text for translation.

**Request Body:**
```json
{
  "text": "Hello world, welcome to our privacy-focused translator.",
  "source_language": "en",
  "target_language": "es"
}
```
*(Use `"source_language": "auto"` to trigger automatic source detection).*

**Response:**
```json
{
  "success": true,
  "data": {
    "original_text": "Hello world, welcome to our privacy-focused translator.",
    "translated_text": "Hola mundo, bienvenido a nuestro traductor enfocado en la privacidad.",
    "source_language": "en",
    "target_language": "es",
    "success": true
  }
}
```

---

### 4. Translation History & Analytics

- **`GET /api/history`**: Paginated history search and filter.
  - Query parameters: `page`, `page_size`, `search`, `source_lang`, `target_lang`, `sort_by`, `sort_dir`.
- **`GET /api/history/{id}`**: Fetch details for a specific translation entry.
- **`GET /api/history/stats`**: Retrieve usage metrics and language distribution counts.
- **`DELETE /api/history/{id}`**: Remove an item from the history record.
- **`DELETE /api/history`**: Clear all saved translation records.

---

## 🧪 Testing & Quality Assurance

Both frontend and backend are covered by comprehensive automated test suites.

### Running Backend Tests
```bash
cd backend
pytest -v
```

### Running Frontend Tests & Linting
```bash
cd frontend

# Run unit and component tests
npm run test

# Run Oxlint static analysis
npm run lint

# Verify TypeScript compilation and production build
npm run build
```

---

## ❓ Troubleshooting & FAQ

### 1. "Engine is offline" or status indicator stays red
- **Cause:** The LibreTranslate process is not running or is blocked on port `5000`.
- **Solution:** Verify `LIBRETRANSLATE_URL` in `backend/.env`. If running manually, start the engine via `libretranslate --port 5000` and confirm `http://127.0.0.1:5000` is accessible in your browser.

### 2. Language models missing on first translation
- **Cause:** LibreTranslate downloads language models upon first installation or language addition.
- **Solution:** Allow several minutes on the initial startup for Argos Translate models to finish downloading. Ensure your network connection is active during model downloads.

### 3. Port conflict (8000 or 5173 already in use)
- **FastAPI (8000):** Update `APP_PORT` in `backend/.env`.
- **Vite (5173):** Run `npm run dev -- --port <new-port>`.

### 4. Audio pronunciation does not play
- **Cause:** The Text-to-Speech (TTS) feature utilizes the browser's built-in `window.speechSynthesis` API.
- **Solution:** Ensure your browser has media permissions enabled and has voice packs installed for the target language (e.g., Windows Language Voice packs or macOS Voice Over).

---

## 📄 License

This project is licensed under the [MIT License](LICENSE). You are free to modify, distribute, and utilize it in private or commercial settings.
#   V e r b a X  
 