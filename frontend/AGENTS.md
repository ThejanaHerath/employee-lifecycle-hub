# Frontend AGENTS.md (`frontend/`)

## Stack & Conventions
- **Language:** Plain **JavaScript (`.js` / `.jsx`)** with Vite + React + Tailwind CSS + `@supabase/supabase-js`. **Do NOT convert files to TypeScript (`.ts` / `.tsx`).**
- **Commands:**
  - Install: `npm install`
  - Dev server: `npm run dev` (runs on `http://localhost:5173`)
  - Production build check: `npm run build` (must succeed cleanly for Netlify deployment)

## Key UI & UX Requirements
1. **Login Screen (`US-01` – `US-05`):**
   - Must visibly display **Forgot password?** and **Change password** actions directly on the login screen (per Dec 8 lecturer requirement).
   - **Forgot password?**: Opens email recovery form; always shows the exact same neutral confirmation message whether the email exists or not.
   - **Change password**: If clicked while signed out, authenticates the user first, then opens the change-password form requiring current password verification before updating.
2. **Role-Scoped Navigation (6 Personas):**
   - Render navigation tabs and views strictly matching the signed-in user's `role` (`HR`, `IT_ADMIN`, `AUDITOR`, `MANAGER`, `EMPLOYEE`, `PAYROLL_ADMIN`), backed by server-side FastAPI role checks.
   - **HR (`Nadeesha`):** Employee Directory (search by name/email), Register New Hire form (including optional `github_username`), Employee Detail view (with per-platform Onboarding Progress badges & Record Exit modal; Sprint 2 adds Role/Manager/Team/Leave modals).
   - **IT Admin (`Kavindu`):** Configured Connectors cards, Event Delivery Inspector (showing event JSON envelope, dispatch status vs. observed platform access, sanitized errors, duplicate-delivery test trigger, and Sprint 2 Retry/Replay/Rules/Drift views), plus a **Mock Workspace Directory Viewer** so reviewers can visually inspect provisioned/revoked mock accounts live during demos.
   - **Security Auditor (`Dilani`):** Read-only chronological access audit history & immutable entry detail modal.
   - **Department Manager (`Roshan`):** Direct reports table & report's assigned access drawer.
   - **Employee (`Amaya`):** Own profile, active platform access cards, and **Manage password** external link on eligible sign-in accounts (omitted on sync-only Mock Payroll).
   - **Payroll Admin (`Chaminda`):** Read-only Mock Payroll profile status (`ACTIVE` / `EXITED`) and latest payroll sync outcome table.
3. **Environment Variables:** Only use `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_API_BASE_URL` in frontend code. Never bundle any secret key.
