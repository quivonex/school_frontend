# School ERP: React frontend

Web panel for the `school_claude` Django backend. It uses React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Axios and Lucide icons. The backend is used as-is: every call matches its endpoints, payloads and role table.

## Requirements
- Node.js 20.19 or newer (Node 22 LTS recommended) and npm
- Python 3, only for `npm run sync-policy`
- The `school_claude` backend running, for example on `http://127.0.0.1:8000`

## Setup

```bash
npm install
cp .env.example .env.local        # Windows: copy .env.example .env.local
# edit VITE_API_BASE_URL if the backend is not on http://127.0.0.1:8000
npm run dev                       # http://localhost:5173
```

### Backend settings for local development
In the backend `.env`, CORS must allow the dev server. Either keep `CORS_ALLOW_ALL_ORIGINS=True` (the default) or set:
```
CORS_ALLOW_ALL_ORIGINS=False
CORS_ALLOWED_ORIGINS=http://localhost:5173
```
In production, list the real panel address there instead.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint |
| `npm test` | Unit and component tests (Vitest + Testing Library) |
| `npm run build` | Type check, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run sync-policy` | Copy the backend role table (`../school_claude/accounts/access_policy.py`) into `src/config/accessPolicy.ts` |

**Run `npm run sync-policy` whenever the backend's `access_policy.py` changes**, so menus and buttons match the server's rules. If the backend is somewhere else, run `python scripts/sync_policy.py <path-to-school_claude>`.

## Environment variables (`.env.local`)

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Backend API root. Use `/api/v1`; the old URLs also work there. |
| `VITE_APP_NAME` | `School ERP` | Name in the sidebar, login page and browser tab |
| `VITE_API_TIMEOUT_MS` | `30000` | Request timeout. PDF downloads get three times this. |
| `VITE_REMEMBER_STORAGE` | `local` | Where "Keep me signed in" stores the refresh token: `local` survives closing the browser, `session` lasts only for the tab |

Values are baked in at build time: rebuild after changing them. Never put secrets in these files, because everything in them ends up in the browser.

## Folder structure

```
src/
  api/          client (tokens, refresh, errors), normalize (one reply format), pdf, one file per backend app
  auth/         AuthProvider, useAuth, guards (RequireAuth, RequireModule, RequireRole), permissions, Can
  config/       env, roles, navigation (every module: route, icon, who can see it), accessPolicy (generated)
  components/   ui (buttons, inputs, modal, toast...), data (DataTable, Pagination, SearchInput), form (useForm)
  layout/       AppLayout, Sidebar, Navbar, Breadcrumbs, UserMenu, AuthLayout, PublicLayout
  pages/        auth, account, privacy, errors, Dashboard, ComingSoon, platform, setup, masters, users,
                students, admissions, teachers, staff, classrooms, events, public (no-login admission pages)
  hooks/  utils/  styles/  test/
```

## Public pages (no login)
- `/enquiry/:schoolId`: admission enquiry (brochure application) and brochure-fee payment by UPI QR.
- `/apply/:schoolId`: full admission form.
- `/enquiry-status`: status by application ID, contact number or e-mail code.

Admins find these links, ready to copy, under Admissions → Overview.

## Adding a module (next batches)
1. Add `src/api/<app>.ts` with the endpoints, exactly as in the backend views.
2. Add pages under `src/pages/<module>/` and build them from `components/ui` and `components/data`.
3. In `src/router.tsx`, replace the module's "coming soon" route; its `navigation.ts` entry already controls who sees it.
4. Hide actions the role cannot use with `<Can endpoint="...">` or `usePermissions().can(...)`.

## Final documents
| File | What it covers |
|---|---|
| `PROJECT_COMPLETION_REPORT.md` | Batches 1–7 summary, remaining work, backend dependencies, security review, readiness |
| `FINAL_API_COVERAGE.md` | Every backend API with method, roles, screen and status |
| `FINAL_TEST_REPORT.md` | What was tested, how, and what is still blocked |
| `DEPLOYMENT_GUIDE.md` | Production build, Nginx / Docker, HTTPS, smoke tests, rollback |
| `BATCH_FE_1.md` … `BATCH_FE_7.md` | Notes per delivery batch |
