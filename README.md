# AutoDB — AI-Powered Automated Database Generator

AutoDB is a full-stack database design and migration workbench that turns natural-language application descriptions into Zod-validated schemas, interactive ER diagrams, and executable migrations for **Neon PostgreSQL** and **MongoDB**.

---

## Key Features

- **User Authentication & Per-User Isolation**: Register and log in with salted `crypto.scrypt` password hashes and signed HMAC-SHA256 session tokens (`7d` expiry). All projects, connections, and migration logs are scoped to the authenticated user.
- **Natural-Language Schema Generation**: Generates structured JSON schemas (entities, field types, primary keys, foreign keys, required/unique constraints, and `one-to-one` / `one-to-many` / `many-to-many` relationships) using Groq, Gemini, or Hugging Face Router, normalized and validated with Zod.
- **Atlas-Style Interactive ER Workbench**:
  - **Schema Tree & Search**: Browse and filter tables, columns, primary keys, and foreign keys; clicking a table centers the ER diagram on it.
  - **Visual ER Canvas (React Flow)**: Drag entities to arrange layouts, connect entity handles directly to create relationships, switch between `ERD`, `SQL Plan`, `MongoDB Plan`, and `Schema JSON` views, or trigger `Auto-Layout`.
  - **Conversational AI Refinement**: Use the built-in `PromptBar` (supporting `@table` mentions and `/` schema commands) to request incremental schema updates while preserving existing node positions.
  - **Manual Inspector**: Add/rename/delete tables and columns, change data types (`uuid`, `string`, `text`, `integer`, `float`, `boolean`, `timestamp`, `json`), toggle `PK` / `Req` / `UQ`, set foreign keys, and manage relationships.
- **Encrypted Database Connection Vault**: Validates target Neon PostgreSQL or MongoDB connections live (`SELECT 1` / `ping`) before saving, masks connection metadata, and encrypts credentials at rest using **AES-256-GCM** (`ENCRYPTION_KEY`).
- **Safe Migration Preview & Execution**:
  - **PostgreSQL**: Generates transactional SQL (`CREATE TABLE IF NOT EXISTS`, primary keys, auto-aligned foreign-key types, unique indexes before foreign-key constraints, and `many-to-many` join tables) executed inside `BEGIN ... COMMIT` / `ROLLBACK`.
  - **MongoDB**: Generates `$jsonSchema` collection validators and indexes (`createCollection` / `collMod` and `createIndex`).
  - Requires explicit user confirmation before executing any migration and records `PENDING`, `APPLIED`, or `FAILED` status and scripts in the application database.

---

## Tech Stack

- **Frontend**: Next.js `15.5.29` (App Router, TypeScript), React `19`, Tailwind CSS `v4`, React Flow (`@xyflow/react`), Framer Motion / Motion, GSAP (`StrokeText`), Hugeicons & Lucide Icons
- **Backend**: Node.js, Express.js (TypeScript), Zod
- **Application Database & ORM**: Neon PostgreSQL + Prisma ORM (`User`, `Project`, `DatabaseConnection`, `Migration`)
- **Target Database Drivers**: `pg` (PostgreSQL / Neon) and `mongodb` (MongoDB)
- **AI Providers**: Groq (`GROQ_API_KEY`), Google Gemini (`GEMINI_API_KEY`), or Hugging Face Router (`HUGGINGFACE_API_KEY`)

---

## Project Structure

```text
Automation DB/
├── backend/
│   ├── prisma/schema.prisma          # User, Project, DatabaseConnection, Migration models
│   ├── src/
│   │   ├── index.ts                  # Express entrypoint, CORS & route mounting
│   │   ├── lib/
│   │   │   ├── auth.ts               # scrypt password hashing, HMAC-SHA256 JWT & requireAuth
│   │   │   ├── crypto.ts             # AES-256-GCM credential encryption/decryption
│   │   │   └── prisma.ts             # Singleton Prisma client
│   │   ├── routes/
│   │   │   ├── auth.ts               # /api/auth/*
│   │   │   ├── projects.ts           # /api/projects/* & AI schema refinement
│   │   │   ├── connections.ts        # Target DB validation & encrypted storage
│   │   │   └── migrations.ts         # Preview, confirmed apply & history
│   │   ├── services/
│   │   │   ├── aiSchemaService.ts    # Prompt generation, refinement & Zod validation
│   │   │   ├── dbConnector.ts        # pg & mongodb connection validation + execution
│   │   │   └── migrationGenerator.ts # PostgreSQL DDL & MongoDB plan generators
│   │   └── types/schema.ts           # Canonical Zod schema definitions
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── page.tsx              # Public landing page (logged out) / Workspace dashboard
    │   │   ├── login/page.tsx        # Split login view
    │   │   ├── register/page.tsx     # Split registration view
    │   │   ├── migrations/page.tsx   # Global migration audit history
    │   │   └── projects/
    │   │       ├── new/page.tsx      # Natural-language project creation
    │   │       └── [id]/
    │   │           ├── schema/       # 3-pane ER workbench (Tree/AI, Canvas, Inspector)
    │   │           ├── connect/      # Target DB selection, test & encrypted save
    │   │           ├── migrate/      # Script preview, confirmation & apply
    │   │           └── history/      # Per-project migration history
    │   ├── components/               # Navbar, BrandLogo, EntityNode, UI & React Bits components
    │   └── lib/                      # API client, auth token helpers & live SQL/Mongo preview
    └── .env.example
```

---

## End-to-End Workflow

1. **Register / Sign In** (`/register`, `/login`): Create an account to open your personal workspace.
2. **Describe Application** (`/projects/new`): Enter a project name and natural-language description (e.g., *"Build an e-commerce database with users, products, orders, payments, and reviews"*).
3. **Inspect & Edit ER Diagram** (`/projects/[id]/schema`):
   - Explore tables and columns in the left **Schema Tree**, or switch to **AI Assistant** to modify the schema conversationally.
   - Drag entity nodes, connect handles to add relationships, switch to `SQL Plan` / `MongoDB Plan` / `Schema JSON`, or edit fields and constraints in the right **Manual Inspector**.
   - Click **Save** or **Connect DB**.
4. **Connect Target Database** (`/projects/[id]/connect`): Choose **Neon PostgreSQL** or **MongoDB**, enter your connection string, click **Test Connection** to validate connectivity, then click **Validate & Save Connection** (encrypted at rest via `ENCRYPTION_KEY`).
5. **Preview & Confirm Migration** (`/projects/[id]/migrate`): Review the generated PostgreSQL SQL script or MongoDB collection/index plan, check the confirmation box, and click **Apply Migration**.
6. **Review Audit History** (`/projects/[id]/history` or `/migrations`): Inspect execution status (`APPLIED`, `FAILED`, `PENDING`), timestamps, target host metadata, error details, and full scripts.

---

## Local Setup

### Prerequisites
- Node.js `18+` (tested on Node `24.x`)
- A **Neon PostgreSQL** database for the application database (`DATABASE_URL`)
- An API key for at least one AI provider (`GROQ_API_KEY`, `GEMINI_API_KEY`, or `HUGGINGFACE_API_KEY`)

### 1. Backend Setup

```powershell
cd backend
npm install
copy .env.example .env
```

Configure `backend/.env`:

```env
ENCRYPTION_KEY=<64-hex-character-32-byte-key>
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://user:password@host/neondb?sslmode=require
FRONTEND_URL=http://localhost:3000

# Configure at least one AI provider (evaluated in order: Groq -> Gemini -> Hugging Face)
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
HUGGINGFACE_API_KEY=
HF_MODEL=mistralai/Mistral-7B-Instruct-v0.3

# Optional (defaults to ENCRYPTION_KEY if omitted)
JWT_SECRET=
```

Generate a 64-character hex `ENCRYPTION_KEY` if needed:
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Sync the Prisma schema to your Neon database and start the backend:
```powershell
npm run prisma:generate
npm run prisma:push
npm run dev
```

The backend runs on `http://localhost:4000` (`GET /api/health` returns `{"ok":true,"service":"autodb-backend"}`).

### 2. Frontend Setup

In a new terminal:

```powershell
cd frontend
npm install
copy .env.example .env.local
```

Configure `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Start the frontend development server:
```powershell
npm run dev
```

Open `http://localhost:3000`.

---

## API Reference

All `/api/projects`, `/api/connections`, and `/api/migrations` endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/auth/register` | Create user account and return session token |
| `POST` | `/api/auth/login` | Authenticate user and return session token |
| `GET` | `/api/auth/me` | Return current authenticated user |
| `GET` | `/api/projects` | List authenticated user's projects |
| `POST` | `/api/projects` | Generate and validate schema from prompt |
| `GET` | `/api/projects/:id` | Get project with connections & migrations |
| `PATCH` | `/api/projects/:id/schema` | Validate and save edited schema |
| `POST` | `/api/projects/:id/ai-edit` | Refine existing schema with AI instruction |
| `DELETE` | `/api/projects/:id` | Delete project |
| `POST` | `/api/projects/:id/connections/validate` | Test target PostgreSQL or MongoDB connection |
| `POST` | `/api/projects/:id/connections` | Validate, encrypt, and save connection |
| `DELETE` | `/api/connections/:connectionId` | Remove saved connection |
| `POST` | `/api/projects/:id/migrations/preview` | Generate PostgreSQL SQL or MongoDB JSON preview |
| `POST` | `/api/projects/:id/migrations/apply` | Execute migration (`confirmed: true` required) |
| `GET` | `/api/projects/:id/migrations` | List migration history for a project |
| `GET` | `/api/migrations` | List all migrations across user's projects |

---

## Production Build & Deployment

### Backend (`backend/`) — Render / Railway / Node Host
- **Build Command**: `npm install && npm run build` (`postinstall` runs `prisma generate`, `build` runs `tsc`)
- **Start Command**: `npm start`
- **Required Env Vars**: `DATABASE_URL`, `ENCRYPTION_KEY`, `FRONTEND_URL` (comma-separated allowed origins), and your AI key (`GROQ_API_KEY` / `GEMINI_API_KEY` / `HUGGINGFACE_API_KEY`).

### Frontend (`frontend/`) — Vercel
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Required Env Var**: `NEXT_PUBLIC_API_URL=https://<your-backend-domain>/api`

### Verification Commands
```powershell
# Backend
cd backend; npm run build

# Frontend
cd frontend; npm run lint; npx tsc --noEmit; npm run build
```
