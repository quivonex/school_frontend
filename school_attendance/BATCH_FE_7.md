# Frontend batch 7: privacy administration, audit log, role dashboards, hardening and release preparation

This is the last batch of the 7-batch plan. The Django backend was not changed. It was re-checked at commit **0dbbd5e**, still the latest on GitHub on 30 Nov 2026.

Batches 1–6 are preserved; the only changes to their files are listed in §2. The **trust list fix is kept**: `schoolsApi.listTrusts()` and `useTrusts` are untouched. `school/trust_list/` is still not in the GitHub backend, so it works only with your local backend.

Related documents:
- `FINAL_API_COVERAGE.md`: all 413 backend APIs.
- `FINAL_TEST_REPORT.md`
- `DEPLOYMENT_GUIDE.md`
- `PROJECT_COMPLETION_REPORT.md`

## 1. What was built

### 1.1 Privacy administration (`/audit/deletion-requests`)
Endpoints (checked in `accounts/views.py`):
- `GET auth/data-deletion/requests/?status=pending|rejected|completed`
- `POST auth/data-deletion/process/ {id, action: approve|reject, note}`

Both are for admins and the super admin.

| Feature | Behaviour |
|---|---|
| Request list | Person, role, reason, date, status, processed time and note. Filter by Pending / Erased / Rejected / all. The super admin also sees the school. |
| Erase (approve) | Confirmation dialog: you must type the username. An optional note. The warning says it can't be undone, the login is disabled, and marks, attendance and fees are kept (the backend's `anonymize_user`). |
| Reject | The note is required. |
| Backend rules shown in the UI | Your own request can't be processed ("Your own request"). Only the super admin can erase a school admin ("Super admin only"). |

The user-side pages from batch 1 are unchanged:
- Consent: `GET/POST auth/consent/`, with history.
- My data: `GET auth/my-data/`, shown and downloadable.
- Delete my data: `POST auth/data-deletion/`. If a request is already pending, the backend returns it.

The backend has **no endpoint for a user to read their own request status**. The delete page shows the status the backend returns when the request is sent.

### 1.2 Audit log (`/audit`): read-only
Endpoint: `GET auth/audit-logs/` (admins: their own school; super admin: all schools).

| Feature | Behaviour |
|---|---|
| List | Time, user and role, action (method + path), module (taken from the path), result (status code, coloured by outcome), IP; the super admin also sees the school. |
| Filters (all server-side) | Username (exact), path contains, role, action (method), status code, date from/to (checked), school (super admin). Text filters are **debounced**; changing a filter cancels the previous request (**AbortController**). |
| Pagination | Server paging (`page`, `page_size`; 10/25/50/100). Without paging the backend stops at 500 rows, so the screen always pages. |
| Detail | Every stored field, including duration and user agent. Request bodies are never stored by the backend. |

### 1.3 Role dashboards (`/`)
There is no dashboard endpoint. Every number comes from an authorized list:
- **Counts** use the backend's opt-in pagination (`page=1&page_size=1`) and read `pagination.count`, the full filtered count.
- **Lists that are already complete** are counted directly.
- **A failed call** shows "–" with the reason; nothing is guessed (`pages/dashboard/dashboardData.ts`).

| Role | Shows |
|---|---|
| Super admin | Trusts, schools (active), school admins, active teachers and students (all schools), pending reporting requests, pending deletion requests, API calls today, refused calls (403) today, recent audit activity. **School-wise** student / teacher counts on request. Quick actions. |
| Admin | Students, teachers, staff, classrooms and standards. Today: student attendance records (and how many have in + out), teachers checked in / out, pending leave (teacher + student), pending deletion requests. Vehicles and students on transport, library copies, books out and overdue. Fees links to the collection report (no school-wide fee endpoint, so no number). Upcoming events, recent notices, quick actions. |
| Teacher | Today's check-in status, classes and subjects (and the class-teacher class), leave balance (casual · sick · paid) and pending applications, homework still due, today's timetable, notices, events, quick actions. |
| Student | Class and roll number, days present this month (or "not available", see §6), fees paid / pending (backend amounts), transport vehicle, today's timetable, homework due, notices, coming holidays, quick actions. |
| Staff | Visitors today and still inside, books out and overdue, notices, upcoming events. A note says the backend has no staff attendance, leave or duty roster. |
| Driver | Today's attendance, vehicles, routes, link to the driver portal. A note says the backend has no student list or notices for drivers. |

The "All your modules" list and the account tips stay below each dashboard. A pending-consent reminder appears when consents are unanswered.

### 1.4 Hardening and performance
- **Route-based code splitting:** 99 pages load on first visit (`utils/lazyNamed.ts`, typed per export). Login, public pages, the dashboard and the error pages stay in the main chunk. The `react` / `react-router` and `axios` code is split into vendor chunks (`vite.config.ts`).
- **Chunk load errors:** after a new deployment, an open tab that can't fetch an old chunk gets "This page could not be loaded. Reload to continue." instead of a crash.
- **Error messages:** added 408, 409 and 504 messages. On any **5xx**, exception-looking text (tracebacks, SQL, file paths, HTML error pages, very long text) is replaced by the standard "Something went wrong on the server" message. Friendly backend messages are still shown. Covered by tests.
- **Request cancellation:** the API client throws a `CancelledError` for aborted requests, which screens ignore (no false error toast).
- **No localhost in production:** without `VITE_API_BASE_URL`, a production build uses the same origin `/api/v1`. Only dev and test fall back to `http://127.0.0.1:8000/api/v1`.
- **Mobile overflow fix:** long dashboard list rows stretched the page to 483 px on a 390 px phone. Fixed with `min-w-0` on list cards and truncated text.

### 1.5 Deployment preparation
- `.env.example` now holds placeholders only, with `VITE_API_BASE_URL=https://your-backend-domain.com/api/v1/` (a trailing slash is accepted).
- `deploy/nginx.conf`:
  - HTTPS with an HTTP→HTTPS redirect.
  - SPA fallback.
  - Long cache for hashed assets; `index.html` never cached.
  - gzip and security headers (HSTS, nosniff, frame DENY, referrer policy, camera/geolocation self, a CSP template).
  - An optional same-origin `/api/` proxy.
- `Dockerfile` (Node 22 build → Nginx), `deploy/nginx.docker.conf` and `.dockerignore`.
- Full steps are in `DEPLOYMENT_GUIDE.md`.

### 1.6 Corrections to earlier batch notes
- **Teacher reporting review (batch 6, C3).** The backend lets the **super admin** call every URL, including ones missing from `access_policy.py`. So `superuser/Treporting-request/update/` works for the super admin, the only role with the screen. `BATCH_FE_6.md` and the page were corrected.

## 2. New and modified files

**New (19):**
```
src/api/audit.ts
src/hooks/useDebounce.ts
src/utils/lazyNamed.ts
src/pages/audit/        AuditLogPage, DeletionRequestsPage, AuditBits
src/pages/dashboard/    AdminDashboards, PersonalDashboards, Widgets, dashboardData.ts (+ .test.ts)
deploy/nginx.conf  deploy/nginx.docker.conf  Dockerfile  .dockerignore
BATCH_FE_7.md  FINAL_API_COVERAGE.md  FINAL_TEST_REPORT.md  DEPLOYMENT_GUIDE.md  PROJECT_COMPLETION_REPORT.md
```
**Modified (18):**
| File | Change |
|---|---|
| `src/router.tsx` | Lazy page imports; audit and deletion-request routes (guarded by endpoint) |
| `src/pages/DashboardPage.tsx` | Role dashboards and consent reminder replace the four account tiles (last sign-in moved to the modules card) |
| `src/api/privacy.ts` | `deletionRequests()`, `processDeletion()` |
| `src/api/client.ts`, `src/api/errors.ts` | `CancelledError` for aborted requests |
| `src/api/normalize.ts` (+ test) | 408 / 409 / 504 messages; technical 5xx text hidden |
| `src/config/env.ts` | Production fallback `/api/v1` instead of localhost |
| `src/config/navigation.ts` (+ test) | `CURRENT_BATCH = 7` |
| `src/auth/permissions.test.ts` | Audit / deletion / own-data permission tests |
| `src/pages/errors/RouteErrorPage.tsx` | Chunk load error message |
| `src/pages/communication/ReportingPage.tsx` | Corrected comment and warning (§1.6) |
| `vite.config.ts` | Vendor chunks |
| `.env.example` | Placeholders only |
| `BATCH_FE_6.md`, `FRONTEND_PLAN.md` | Corrections and status |
| `README.md` | Links to the final documents |

## 3. APIs integrated in this batch
| Endpoint | Method | Roles | Screen |
|---|---|---|---|
| `auth/audit-logs/` | GET | SUPERADMIN, ADMIN | Audit log; dashboards (counts, recent activity) |
| `auth/data-deletion/requests/` | GET | SUPERADMIN, ADMIN | Deletion requests; dashboards |
| `auth/data-deletion/process/` | POST | SUPERADMIN, ADMIN | Deletion requests |

The dashboards also reuse existing list endpoints with count paging: students, teachers, school admins, leave filters and homework filter.

The overall count is in `FINAL_API_COVERAGE.md`:
- 413 backend APIs, of which 394 are frontend-applicable.
- **299 integrated (75.9%)**, or 91.2% of the APIs the screens need.
- **0 tested against a live backend.**

## 4. Role-based access (batch 7 screens)
| Screen | SUPERADMIN | ADMIN | TEACHER | STAFF | STUDENT | DRIVER |
|---|---|---|---|---|---|---|
| Audit log | all schools | own school | – | – | – | – |
| Deletion requests | all; can erase admins | own school; not admins | – | – | – | – |
| Own privacy pages | ✓ (no self-erase for super admin) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dashboard | platform | school | teacher | staff | student | driver |

Unauthorized roles don't see the menu item. Typing the URL gives the 403 page, and the backend refuses the call anyway.

## 5. Testing results
These were run in my sandbox; details are in `FINAL_TEST_REPORT.md`.
- TypeScript strict type check: **0 errors**.
- esbuild bundle with code splitting: OK, 177 chunks.
- **127 / 127** logic tests in 24 files pass (10 new).
- Tailwind 4 compile: OK.
- 11 new screens previewed in Chromium with sample replies: no runtime errors, and no horizontal overflow at 390 px after the fix.

**Not run:**
- `npm install`, `npm run lint`, `npx tsc --noEmit` with the real packages, `npm run build` (vite): the sandbox has no network.
- The two Testing-Library component tests.
- **Any test against a running backend** (no backend, test data or accounts here).

## 6. Known limitations and pending backend issues
- **`student_attendance/retrieve_attendance/` fails on the server (batch 5, A3),** so the student dashboard shows "–" for days present.
- **No dashboard / statistics endpoint.** Dashboards make several small calls, and school-wise counts for the super admin take 2 calls per school (loaded on request).
- **No staff attendance, staff leave, duty roster, driver student lists, driver notices or in-app notifications** in the backend.
- **No school-wide fee summary endpoint,** so the admin dashboard links to the collection report instead of showing a number.
- **No `package-lock.json`:** the sandbox has no npm network. Run `npm install` once and commit the generated lock file.
- **The project uses React 19 and React Router 7** (as set up in batch 1), not React 18. Everything works with these versions; it is mentioned because the batch 7 brief says React 18.
- **All earlier backend issues remain open,** for example: duplicate notices on full edit, library returns not restoring copies, the fee PDF template missing, and college departments only. The full list is in `PROJECT_COMPLETION_REPORT.md` §4.
