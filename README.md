# Mindwell

> **"A little space for everything you feel."**

Mindwell is a calm, private emotional journaling and comfort web application inspired by the quiet habit of writing down thoughts on paper.

Unlike performance-driven wellness apps, Mindwell **never judges, scores, classifies, or tracks emotions**. There are no mood charts, no sentiment labels, and no writing streaks—only a peaceful, personal space to write freely, talk things out, and keep comforting things close.

---

## Key Features

### Journaling & Letters
- **Private Notebook:** Distraction-free journal editor with optional titles, search by title or content, date sorting, creation & last-edited timestamps, local draft saving, and autosave.
- **Just Let Me Write (Quick Vent Mode):** One-click, full-screen blank writing space with zero prompts, zero AI, and zero emotion selection—save to your journal or discard cleanly.
- **Voice Journaling:** Browser-based speech-to-text transcription (Web Speech API) that converts spoken thoughts into editable journal text with graceful handling of unsupported browsers or declined microphone permissions.
- **Letters I Never Sent:** Private unsent letters addressed to someone missed, someone you are upset with, your past self, your future self, or anyone else—stored privately and never sent.
- **Letters to Future Me:** Seal a letter to unlock tomorrow, in 30 days, 6 months, 1 year, or on a custom date. Sealed letters remain locked until their opening date arrives.

### Talk it out (AI Companion)
- **Gemini-Powered Companion (Backend-Only API Key):** Calm, empathetic conversational support via a modular AI provider interface (`GeminiAIProvider`).
- **Two Modes:**
  - **Listen Mode:** Short, gentle reflections that acknowledge without rushing into unsolicited advice.
  - **Help Me Think Mode:** Thoughtful, open-ended reflective questions to help untangle thoughts.
- **Conversation Management:** Create, rename, delete, clear history, and use gentle conversation starters.
- **Words I Needed:** Save, favorite, copy, or delete comforting AI replies, or save any message or conversation directly into your journal.
- **Strict Privacy:** Journal entries and unsent letters are **never** sent to the AI automatically. Users can explicitly opt in with *"Share this entry with Talk it out"*.

### Comfort & Personalization
- **A Little Reminder:** Curated original and verified quotations across 11 categories (*Comfort, Motivation, Calm, Self-love, Hope, Confidence, Healing, Happiness, Letting Go, Strength, New Beginnings*), with *Surprise Me*, *Show Another*, favorites, copy, share, and *Save to My Space*.
- **The Little Things Jar:** Save small positive memories with optional titles, tags, and private photo uploads, plus a *Revisit a Little Thing* random picker.
- **Personal Comfort Collection:** Organize favorite songs, quotes, photos, personal reminders, memories, and kind messages.
- **Comfort Corner:**
  - Interactive **Breathing Circle** (4s inhale / 4s hold / 6s exhale)
  - **5-4-3-2-1 Grounding Exercise**
  - **Ambient Sounds** (Rain, Ocean, Forest, Wind synthesized locally via Web Audio API)
  - **No Words Today** distraction-free quiet space
- **My Space & Settings:** Unified personal collection hub, optional guilt-free daily reminder time (off by default), and permanent account & data deletion.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, Framer Motion
- **Backend:** Python, FastAPI, SQLAlchemy 2, Pydantic v2, PyJWT, bcrypt, Google GenAI SDK (`google-genai`)
- **Database:** SQLite for local development (PostgreSQL-ready via `DATABASE_URL`)
- **Testing:** Pytest + FastAPI `TestClient`, TypeScript compiler (`tsc`), Vite build, and `oxlint`

---

## Screenshots

> Add screenshots of your running Mindwell instance here before publishing to your portfolio:
> - Landing Page & Philosophy
> - Dashboard Overview
> - Journal & "Just Let Me Write" Mode
> - Talk it out (Listen / Help Me Think)
> - Comfort Corner & My Space

---

## Folder Structure

```text
MindWell/
├── .env.example
├── README.md
├── backend/
│   ├── .env.example
│   ├── pyproject.toml
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── api/routes/
│   │   │   ├── auth.py
│   │   │   ├── chat.py
│   │   │   ├── comfort.py
│   │   │   ├── dashboard.py
│   │   │   ├── journal.py
│   │   │   ├── letters.py
│   │   │   ├── memories.py
│   │   │   ├── quotes.py
│   │   │   ├── settings.py
│   │   │   └── uploads.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── security.py
│   │   ├── db/
│   │   │   └── base.py
│   │   ├── models/
│   │   │   └── models.py
│   │   ├── schemas/
│   │   └── services/
│   │       ├── ai_service.py
│   │       ├── auth_service.py
│   │       ├── quote_seed.py
│   │       └── upload_service.py
│   └── tests/
│       └── test_mindwell.py
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── index.css
        ├── components/
        ├── context/
        ├── pages/
        ├── services/
        ├── types/
        └── utils/
```

---

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env`:
- Set a strong random `SECRET_KEY`.
- Add your `GEMINI_API_KEY` from Google AI Studio if you want live Gemini responses (if left blank, Talk it out uses gentle placeholder replies cleanly).

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

### 3. Database Setup

No manual migration step is required for local development. When FastAPI starts, SQLAlchemy automatically initializes all tables in `mindwell.db` (or your configured PostgreSQL `DATABASE_URL`) and seeds the curated quote library.

---

## Running the Project

Start the backend server (from `backend/`):
```bash
uvicorn app.main:app --reload --port 8000
```

Start the frontend dev server (from `frontend/`):
```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing

Run backend tests:
```bash
cd backend
pytest -v
```

Run frontend build & lint checks:
```bash
cd frontend
npm run build
npm run lint
```

---

## API Overview

| Domain | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `DELETE /api/auth/account` |
| **Dashboard** | `GET /api/dashboard` |
| **Journal** | `GET/POST /api/journal`, `GET/PATCH/DELETE /api/journal/{id}` |
| **Letters** | `GET/POST /api/letters/unsent`, `PATCH/DELETE /api/letters/unsent/{id}`, `GET/POST /api/letters/future`, `GET/DELETE /api/letters/future/{id}` |
| **Talk it out** | `GET/POST /api/chat/conversations`, `GET/PATCH/DELETE /api/chat/conversations/{id}`, `POST /api/chat/conversations/{id}/messages`, `DELETE /api/chat/conversations/{id}/messages`, `POST /api/chat/conversations/{id}/save-to-journal`, `GET/POST /api/chat/saved-responses`, `PATCH/DELETE /api/chat/saved-responses/{id}` |
| **Quotes** | `GET /api/quotes/categories`, `GET /api/quotes/random`, `GET /api/quotes/favorites`, `POST/DELETE /api/quotes/{id}/favorite` |
| **Memories** | `GET/POST /api/memories`, `GET /api/memories/random`, `PATCH/DELETE /api/memories/{id}` |
| **Comfort** | `GET/POST /api/comfort`, `PATCH/DELETE /api/comfort/{id}` |
| **Settings & Uploads** | `GET/PATCH /api/settings`, `POST /api/uploads/image`, `GET /api/uploads/{user_folder}/{filename}` |

---

## Security & Privacy Notes

- Passwords are hashed with `bcrypt`; plaintext passwords are never stored.
- Authentication uses signed JWT Bearer tokens; protected routes reject unauthenticated requests.
- Every resource query (journal entries, letters, conversations, memories, comfort items, and uploaded images) enforces `user_id == current_user.id` on the backend.
- `GEMINI_API_KEY` lives exclusively in `backend/.env` and is never exposed to the frontend bundle.
- Note: Mindwell provides per-account isolation and standard transport/server security rather than client-side end-to-end zero-knowledge encryption.

---

## Future Improvements

- Alembic database migrations for production PostgreSQL deployments
- Optional export of a user's private journal and letters as JSON or Markdown
- Optional browser push/Web Notification reminders when explicitly enabled by the user
- Offline-first draft synchronization for mobile browsers
