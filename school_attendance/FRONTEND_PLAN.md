# School Management System: React frontend plan

Frontend for the `school_claude` Django backend (commit 0dbbd5e). The backend is **not changed**. Any gaps are listed in section 7.
The full endpoint list is in `API_INVENTORY.md` (406 endpoints).

**Revised 29 Nov 2026:** the frontend is delivered in **7 batches** (previously 9). All 25 modules, all six roles and every backend-supported function are kept; only their grouping into batches changed. All 7 batches are delivered (see PROJECT_COMPLETION_REPORT.md).

## 1. What the backend gives the frontend

| Topic | Backend behaviour | What the frontend does |
|---|---|---|
| Login | `POST /auth/login/ {username, password, role?}` returns `{status, msg, data: {access_token, refresh_token, user}}`. The 6 old role logins still exist. | One login page using `/auth/login/`, with an optional role picker. |
| Tokens | JWT access (60 min) and refresh (1 day), rotated on refresh. `logout-all` and password changes revoke all tokens. | Axios interceptor: attach `Bearer`, refresh once on a 401 (other requests wait for it), log out if the refresh fails. |
| Lockout and rate limits | 5 wrong passwords lock the account for 15 minutes (429 `account_locked`). Login is limited to 20/min per IP. | A clear "locked, try after N minutes" message; a toast on 429. |
| Password | Forgot password sends an e-mail OTP (`password/forgot` → `password/reset`). Change password returns new tokens. Admins can reset a user's password. | Forgot, Reset, Change and Admin-reset screens. |
| Registration | `auth/register/`: super admin can create any role; an admin can create teacher, student, staff or driver logins for their own school. | "Create login" forms. There is no public sign-up, because the backend has none. |
| Roles | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT, DRIVER. A role table covers 354 URLs (`accounts/access_policy.py`). Per-school tab switches come from `school/role/save` and `school/role/retrieve` (RoleTabAccess). | Menus, routes and buttons are shown from the same table, copied into `src/config/accessPolicy.ts` by a sync script, combined with the school's tab switches. |
| School scope | Each user sees only their own school; the super admin sees every school. | Admin screens fill in `school` / `school_id` from the logged-in user. The super admin gets a school picker. |
| Requests | 396 of the 406 endpoints are `POST` with a JSON body, including "retrieve" and "list". | The API layer is written per endpoint, exactly as the backend expects. |
| Replies | The format differs by app: `status` ('success' / 'error' / true / false), `msg` or `message`, `data`, `error` / `errors` (field errors sometimes sit in `data`). | One `normalizeResponse()` turns every reply into `{ok, message, data, fieldErrors}`. Forms show field errors under the right input. |
| Pagination | Opt-in: `?page=&page_size=` on any list returns `pagination: {count, page, page_size, total_pages}`. Without it the reply is unchanged. | Every table uses server pagination, with page sizes of 10, 25, 50 or 100. |
| Search and filters | 31 `*_filter` endpoints (students, teachers, attendance, homework, bus, library, items and others). | A filter bar wired to the filter endpoints; quick search in the table for the current page. |
| Files | 35 views take uploads: photos, documents, attendance selfies. S3 links are temporary when `S3_FILE_URL_MODE=temp`. | `FileUpload` and `ImageUpload` components send multipart forms. Images are fetched fresh, never cached. |
| PDFs | 8 PDF endpoints: bonafide, TC, marksheet, teacher report, daily-teacher by date, fee records, monthly stock, plus `get_pdf_std_marksheet` (still to verify). | `downloadPdf()` fetches the file with the token, then opens or downloads it under the server's filename. |
| Personal data | Aadhaar is masked for non-admins. Consent, My data and the deletion workflow have their own endpoints. | Shown masked as received, never "unmasked" in the browser. Privacy screens for each user plus the admin request queue. |
| API versions | Every URL also works under `/api/v1/`. Swagger is at `/api/docs/` when enabled. | `VITE_API_BASE_URL=https://host/api/v1`, so one setting changes the target. |

## 2. Technology

React 18, TypeScript (strict), Vite, Tailwind CSS, React Router 6, Axios and Lucide icons, as requested.

Dev-only tools:
- ESLint and Prettier
- Vitest and React Testing Library, for components and the API layer

There's no UI framework and no state library. Auth and app state use React context plus small hooks, which keeps the code easy to maintain.

## 3. Folder structure (new repo, separate from the backend)

```
school_frontend/
  .env.example              VITE_API_BASE_URL, VITE_APP_NAME
  index.html  vite.config.ts  tailwind.config.ts  tsconfig.json
  scripts/sync-policy.mjs   reads ../school_claude/accounts/access_policy.py -> src/config/accessPolicy.ts
  src/
    main.tsx  App.tsx
    config/      accessPolicy.ts (generated)  modules.ts (menu, routes, required endpoints)
    api/         client.ts (axios, interceptors, refresh queue)  normalize.ts  pdf.ts  types.ts
                 one file per backend app: auth.ts students.ts teachers.ts fees.ts ...
    auth/        AuthProvider.tsx  useAuth.ts  RequireAuth.tsx  Can.tsx  tokenStorage.ts
    components/
      ui/        Button Input Select Textarea Checkbox Radio DateInput FileUpload ImageUpload
                 Modal ConfirmDialog Drawer Tabs Badge Card StatCard Avatar Spinner Skeleton
                 Toast EmptyState ErrorState Tooltip
      data/      DataTable Pagination FilterBar SearchInput
      form/      FormField FormSection FormActions useForm (validation + server field errors)
    layout/      AppLayout Sidebar Navbar Breadcrumbs SchoolSwitcher UserMenu
    modules/     one folder per module: pages/, components/, types.ts
    pages/       Login ForgotPassword ResetPassword NotFound Forbidden
    hooks/       useApi useDebounce usePagination useMediaQuery
    utils/       format (dates IST, currency INR), validators (same rules as backend), files
    styles/      index.css (Tailwind layers, design tokens)
  tests/         unit + component tests
```

## 4. Design system
- **Look:** Indigo as the primary colour; slate for neutrals; green, amber and red for status. Inter or the system font, an 8-pixel spacing scale, rounded cards and quiet shadows.
- **Layout:**
  - Sidebar that collapses on desktop and slides in on mobile.
  - Top bar with school name, search, notifications and user menu.
  - Page header with breadcrumbs and actions.
- **Tables:** on mobile they turn into stacked cards.
- **Forms:** two columns on desktop, one on mobile, with sticky save and cancel buttons.
- **Accessibility:** labels on every input, focus rings, keyboard-friendly dialogs and good contrast. No decorative animation.

## 5. Modules and screens (25 backend apps)

| # | Module | Backend app (endpoints) | Main screens | Roles (web) | Batch |
|---|---|---|---|---|---|
| 1 | Auth and account | accounts (16) | Login, forgot/reset password, change password, my profile, logout everywhere | all | 1 |
| 2 | Dashboard | (built from list APIs) | layout and shell (batch 1); role-specific cards and today's lists (batch 7) | all | 1 + 7 |
| 3 | Schools and trusts | school_profile (51: part) | trusts, schools, branches, school admins, school filter | super admin | 2 |
| 4 | School setup | school_profile, marksheet | academic years (set current), time master, periods, break times, leave policy, role tab access | admin | 2 |
| 5 | Masters | state (9), superuser (21: part) | state/district/taluka; caste, religion, category | super admin | 2 |
| 6 | Users and logins | accounts | create login (register), admin password reset | admin, super admin | 2 |
| 7 | Students | student_profile (24) | list with filters, add/edit (photo, documents), view, QR, promotion, bonafide, former-student bonafide, TC PDF, food log | admin, teacher, staff (limited) | 3 |
| 8 | Admissions | student_addmission (4), school_brochure (18) | public admission form, admission list, brochure/enquiry, brochure fees, payments, school QR, e-mail OTP | admin, staff; public pages | 3 |
| 9 | Teachers | school_class_teacher (18) | list, add/edit, documents, salary (payment details and report), leave balance, teacher report PDF, year rollover | admin | 3 |
| 10 | Staff | staff (4) | non-teaching staff list and form | admin | 3 |
| 11 | Classrooms and events | school_classroom (14) | classrooms (class teacher), events with images | admin, teacher | 3 |
| 12 | Subjects, homework, timetable | school_homework (25) | subjects, teacher-subject assignment, class timetable, teacher timetable, homework | admin, teacher; student (view) | 4 |
| 13 | Exams and marksheet | marksheet (27) | exams, exam subjects, marks entry, exam timetable, marksheet PDF | admin, teacher; student (view) | 4 |
| 14 | Daily teacher log | Daily_Teacher (7) | lecture descriptions, daily teacher, PDF by date | admin, teacher | 4 |
| 15 | Student attendance | student_attendance (6) | mark by class, filter, reports | admin, teacher | 5 |
| 16 | Teacher attendance | teachar_attendance (6) | check in/out with selfie, filter | admin, teacher, staff | 5 |
| 17 | Leave | teachar_student_leave_app (12), school_leave_calendar (6) | apply and approve teacher/student leave, holiday calendar | all | 5 |
| 18 | Fees | feeStucture (16) | fee structures, fee records, installments, payment status (only admins can mark Completed), fee PDF | admin; teacher/staff view; student own | 5 |
| 19 | Transport | bus (37) | buses, drivers, routes, stops, driver attendance, live bus location (refreshed every few seconds) | admin; driver own | 6 |
| 20 | Library | library (17) | categories, books, issue/return, filters | admin, staff | 6 |
| 21 | Inventory and mess | items (17) | items, monthly stock, waste, usage, day menu, stock PDF | admin, staff | 6 |
| 22 | Front office | school_profile | notices (by role), visitors, staff tours, donations | admin, staff | 6 |
| 23 | Communication | superuser, update_app, school_contact_us, school_emergency_numbers | notices, teacher reporting requests, push send, app versions, contact us, emergency numbers | admin, super admin | 6 |
| 24 | College | college (4) | departments | admin | 6 |
| 25 | Privacy and audit | accounts | my consent, my data download, deletion request (batch 1); admin: deletion queue, audit log (batch 7) | all / admin | 1 + 7 |

Students and drivers mostly use the mobile apps. On the web they get a small portal: own profile, attendance, homework, timetable, marks, fees, leave and notices; drivers get their bus, route and attendance.

## 6. Delivery batches (7 batches, same flow as the backend)
Each batch comes as a zip of new and changed files (with folder paths) plus `BATCH_FE_N.md`, which has the file list, API summary, role access, testing checklist and missing APIs. You run `npm install`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`, and try the screens against your local backend. The next batch starts only when the current one passes and you approve it. No extra batches are added without your approval.

| Batch | Scope | Modules (section 5) | Status |
|---|---|---|---|
| 1 | Foundation, authentication, dashboard layout, sidebar, navbar, profile | 1, 2 (shell), 25 (user privacy pages) | Delivered |
| 2 | Super admin, trusts, school setup, masters, user management, role permissions | 3, 4, 5, 6 | Delivered |
| 3 | Students, admissions, teachers, staff, classrooms, events | 7, 8, 9, 10, 11 | Delivered |
| 4 | Subjects, homework, timetable, exams, marksheet, daily teacher log | 12, 13, 14 | Delivered |
| 5 | Student attendance, teacher attendance, leave, holiday calendar, fees | 15, 16, 17, 18 | Delivered |
| 6 | Transport, library, inventory, mess, front office, communication, college | 19, 20, 21, 22, 23, 24 | Delivered |
| 7 | Privacy (admin side), audit logs, final dashboard data, complete testing, bug fixing, responsive review, deployment | 25 (admin), 2 (data), all | Delivered |

**Batch 1 (delivered):**
- Project setup, theme, UI kit, API client (token refresh, reply normalizing, PDF download).
- Login, forgot / reset / change password, my profile, sign out everywhere.
- Layout: sidebar, navbar, breadcrumbs, user menu, mobile drawer.
- Role-based routing for all six roles, 403/404 pages, dashboard shell.
- Privacy pages for every user: consents, my data, delete my data.

**Batch 2 (delivered):**
- Trusts, schools (list, detail, form), school admins, school switcher for the super admin.
- Academic years, time master, periods, break times, leave policies, role & tab access.
- States, districts, talukas (dependent dropdowns), castes, religions, categories.
- Create login, admin password reset, role access matrix.

**Batch 3: people and classrooms (delivered, see BATCH_FE_3.md)**
- **Students** (`student_prof/`):
  - list with filters and server pagination; add and edit with photo and documents; view
  - QR and barcode; roll numbers; promotion and enrollment history
  - bonafide and former-student bonafide; TC PDF; food log
- **Admissions** (`student_addmission/`, `school_brochure/`):
  - admission list and form, including the public admission page
  - brochure and enquiry, brochure fees, payments, school QR, e-mail OTP pages
- **Teachers** (`teacher_profile/`): list and filters; add and edit; documents; salary (payment details and report); leave balance and history; teacher report PDF; year rollover.
- **Staff** (`staff/`): list, add, edit, view.
- **Classrooms and events** (`school_class/`): classrooms with class teachers and filters; events with images.

**Batch 4: academics (delivered, see BATCH_FE_4.md)**
- **Subjects, homework, timetable** (`school_homework/`): subjects; teacher-subject assignment; class timetable and teacher timetable; homework (class / teacher views, filters).
- **Exams and marksheets** (`marksheet/`):
  - exams and exam subjects; marks entry (class or subject teacher only)
  - exam timetable; marksheet view and PDF
  - check `get_pdf_std_marksheet/` (gap 4)
- **Daily teacher log** (`DT/`): lecture descriptions, daily records, PDF by date.

**Batch 5: attendance, leave and fees (delivered, see BATCH_FE_5.md)**
- **Student attendance** (`student_attendance/`): daily class view, marking by class photo (face recognition), monthly / date-range reports with % and CSV, student history, My attendance.
- **Teacher attendance** (`teach_atte/`): check in and out with a selfie and optional location; daily view, monthly report, history.
- **Leave** (`leave_app/`): teacher and student applications with balances; approval by admin (teachers) or class teacher (students).
- **Holiday calendar** (`school_leave_cal/`): month view with events, upcoming list, CRUD.
- **Fees** (`feeStucture/`):
  - fee structures; assigning fees; offline / online payments as installments; editing a payment
  - printable receipts and statements (the backend fee PDF has no template, see BATCH_FE_5.md §8 F1)
  - class fees and a school collection report built from complete per-class data

**Batch 6: operations and office (delivered, see BATCH_FE_6.md)**
- **Transport** (`school_bus/`): vehicles, drivers (with optional DRIVER login), routes and stops, student vehicle assignment, bus location (last shared position, polled), driver attendance; driver portal with location sharing; "My transport" for students.
- **Library** (`library/`): categories, books, issue, return (return date, typed fine), due date change, overdue list, reports.
- **Inventory and mess** (`item/`): items, monthly stock in / use / waste / adjust, usage, stock PDF; weekly mess menu (the only mess data in the backend).
- **Front office** (`school/`, `school_contact_us/`, `school_help/`): visitors with check-out, staff tours, donations, school contact card and help numbers.
- **Communication:** school notices with audiences and attachments, my notices, notices to schools, teacher reporting (read-only, see BATCH_FE_6.md C3), app versions. No in-app notifications or messaging exist in the backend.
- **College** (`college/`): departments (the only model).

**Batch 7: compliance, dashboard and release (delivered, see BATCH_FE_7.md)**
- **Privacy, admin side:** data deletion request queue (approve / reject).
- **Audit log:** filters by user, role, method, path, status and dates; super admin chooses the school.
- **Final dashboard:** real counts and today's lists per role, built from the list endpoints (gap 2).
- **Complete testing:**
  - full regression of batches 1–6 for all six roles
  - an optional `npm run smoke` script against your backend
- **Bug fixing and responsive review:** desktop, tablet, mobile, accessibility pass.
- **Deployment:**
  - production build, nginx config with security headers / Content-Security-Policy, Docker image
  - deployment guide
  - final list of completed work and remaining backend gaps

**Menu labels:** corrected in batch 3; the "coming in batch N" labels in `src/config/navigation.ts` now follow this 7-batch plan.

## 7. Backend gaps found (reported, not changed)
1. **No permissions endpoint.** The frontend copies the role table at build time (`npm run sync-policy`). If you change `access_policy.py`, re-run the script, or the menu and the server will disagree. A `GET /auth/permissions/` endpoint would remove this step.
2. **No dashboard or statistics endpoint.** The dashboard counts are built from list calls with `page_size=1`, reading `pagination.count`. That's correct but makes several calls; a summary endpoint would be faster.
3. **The `laboratory` app has no models and no URLs,** so it gets no screen.
4. **`marksheet/get_pdf_std_marksheet/` is a test view** (`test_generate_marksheet_pdf`): checked in batch 4. It takes raw HTML and reads fields that don't exist, so it has no button; the marksheet PDF uses `get_student_marksheet/` (see `BATCH_FE_4.md` §8).
5. **No live channel for bus location.** The map polls `buslocation_retrieve_busid` every few seconds.
6. **Reply formats differ by app.** This is handled in one place (`normalize.ts`); listed so future backend work can standardise it.
7. **Refresh token is returned in the reply body,** not as a secure cookie. The frontend keeps the access token in memory and the refresh token in `localStorage`, so a strict Content-Security-Policy on the web server matters. An HttpOnly cookie on the backend would be safer.
8. **No public self-registration.** Logins are created by admins, so there's no sign-up page.

More gaps found while building each module are listed in its batch notes. Batch 2 found: no Branch API, no trust list endpoint, no delete endpoints for most setup records, time master breaks read-only, tab access global across schools, list views that ignore the school (see `BATCH_FE_2.md` §6). Batch 5 found: no manual student attendance, a failing `retrieve_attendance`, a missing fee PDF template, fee totals not updated on edit, no overpayment check, and a teacher being able to change their own leave status (see `BATCH_FE_5.md` §8). Batch 6 found: no mess meals or subscriptions, no in-app notifications or messaging, a college app with departments only (whose update always fails), duplicate notices on full edits, library returns that don't restore copies (see `BATCH_FE_6.md` §7).

## 8. Testing and verification
- **Automated:**
  - TypeScript strict type check and ESLint.
  - Vitest: the API client (refresh queue, normalize, PDF), the auth guard and permission checks, form validators, and key components (DataTable, ConfirmDialog, forms).
- **Against the real backend:** a checklist per module in each batch note (log in as each role, create/edit/delete, filters, pagination, PDF, 403 for blocked actions). An optional `npm run smoke` script logs in and calls each module's list endpoint on your local backend.
- **Limit of my sandbox:** it can't install npm packages, so I can't build or run the app here. As with the backend, you run the checks and send me the log.
