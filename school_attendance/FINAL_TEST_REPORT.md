# Final test report: School ERP frontend

**Date:** 30 Nov 2026. **Frontend:** end of batch 7. **Backend reviewed:** `quivonex/school_claude` commit 0dbbd5e.

## Read this first: what was and was not tested
| Kind of test | Status |
|---|---|
| Static checks: TypeScript strict type check, bundling, CSS compile | **Run, passed** (in my sandbox, with type stubs; see §7) |
| Logic tests: 24 files, 127 tests (API client, token refresh, permissions, menus, form and business rules) | **Run, 127 / 127 passed** |
| Screen previews: Chromium with **sample API replies**, desktop and 390 px phone | **Run** for 96 screen states over batches 1–7; no runtime errors |
| `npm install`, `npm run lint`, `npm run build` (Vite), Testing-Library component tests | **Blocked:** no npm network in the sandbox |
| **End-to-end tests against a running backend** (real logins, real data, all workflows) | **Blocked:** no backend, database, test data or accounts were available to me. **Not one workflow has been executed against the real API.** |

So every API in `FINAL_API_COVERAGE.md` is "Implemented but Not Integration-Tested" at best. The workflows in §2 are **implemented and reviewed, not tested**. §8 gives the exact steps to run them on a test server.

## 1. Role-wise results
| Role | Navigation and route guards | Dashboard | Main screens previewed | Live test |
|---|---|---|---|---|
| SUPERADMIN | Menu from the role table; super admin passes every check (as in the backend). Unit-tested. | Previewed (platform counts, attention items, activity, school-wise) | trusts, schools (desktop + phone), school form, admins, talukas, audit log (phone) | Blocked |
| ADMIN | Own school only (school picker hidden). Unit-tested. | Previewed | 60+ screens over batches 2–7 | Blocked |
| TEACHER | Teacher menu. Teacher-only actions (own leave, own check-in, marks for own subjects). Unit-tested. | Previewed | timetable, homework, daily log form, leave (phone), students (phone), check-in | Blocked |
| STAFF | Operational modules only. Unit-tested. | Previewed | (menus via unit tests) | Blocked |
| STUDENT | Own records only: my attendance, homework, timetable, fees, leave, transport, notices, catalogue. Unit-tested. | Previewed at 390 px | timetable, homework, exam timetable, fees, calendar, books, notices, my transport | Blocked |
| DRIVER | Transport (driver portal) only. Unit-tested. | Previewed at 390 px | driver portal (phone) | Blocked |

## 2. Workflow status (the 8 workflows of the batch 7 brief)
| # | Workflow | Screens that implement it | Status |
|---|---|---|---|
| 1 | Super admin: trust → state → district → taluka → school → school admin → admin login | Trusts, States / Districts / Talukas, School form, School admins, Login | Implemented, reviewed. **Not run** (blocked) |
| 2 | Admin: teacher → classroom → standards / divisions → class teacher → student admission → student login | Teachers, Classrooms (standard + division + class teacher), Admissions, Students, Create login | Implemented, reviewed. **Not run** |
| 3 | Teacher: classroom → attendance → homework → marks → leave | Dashboard, Student attendance (class photo), Homework, Marks entry, Leave | Implemented, reviewed. **Not run** |
| 4 | Student: profile → attendance → homework → timetable → results → fees | Profile, My attendance (backend 500, see §6), Homework, Timetable, Marksheets, My fees | Implemented; attendance month view **blocked by backend bug**. **Not run** |
| 5 | Staff: profile → attendance → leave → notices | Profile, notices. **No staff attendance or staff leave in the backend.** | Partially possible. **Not run** |
| 6 | Driver: vehicle → route → transport details | Driver portal | Implemented. **Not run** |
| 7 | Fees: structure → assign → payment → receipt → pending → report | Fee structures, Student fees, Record payment, Print receipt, Collection report | Implemented (receipt printed in browser; server PDF broken). **Not run** |
| 8 | Privacy & audit: consent → my data → deletion request → processing → audit log | Privacy pages, Deletion requests, Audit log | Implemented. **Not run** |

## 3. Module-wise results
| Module | Logic tests | Preview | Notes |
|---|---|---|---|
| API client, auth, refresh | 6 + 14 (normalize) + 7 (lists) | n/a | see §4 |
| Permissions and menus | 10 + 16 | all role menus | see §5 |
| Setup, masters, schools (batch 2) | validators 5 | 12 screens | |
| People (batch 3) | 8 + 4 + 4 + 2 | 17 screens | |
| Academics (batch 4) | 6 + 5 + 2 + 2 | 14 screens | |
| Attendance, leave, calendar, fees (batch 5) | 6 + 3 + 2 + 5 + 5 | 15 screens | |
| Operations, communication, college (batch 6) | 4 + 4 | 19 screens | |
| Dashboards, audit, privacy admin (batch 7) | 4 | 11 screens | 1 layout bug found and fixed (§6) |

## 4. Authentication tests
| Check | How | Result |
|---|---|---|
| Bearer token sent; anonymous calls send none | `client.test.ts` | Pass |
| 401 → one refresh → retry with the new token | `client.test.ts` | Pass |
| **Parallel 401s share one refresh** (no duplicate refresh requests) | `client.test.ts` | Pass |
| Refresh failure ends the session (no loop) | `client.test.ts` | Pass |
| Validation errors become field errors under inputs | `client.test.ts`, `normalize.test.ts` | Pass |
| 403 / 404 / 409 / 429 / 5xx / network / timeout messages; no technical 5xx text | `normalize.test.ts` (3 new) | Pass |
| Token expiry read from the JWT | `jwt.test.ts` | Pass |
| Login, logout, logout-all, change / forgot / reset password, admin reset, locked account (429) and inactive account against the real backend | — | **Blocked** |
| Tokens and passwords never logged: no `console.log` in the app source; the only `console.error` is the route error page in dev mode | code review | Pass |

## 5. Permission and school isolation tests
| Check | Result |
|---|---|
| `canCall` mirrors the backend: super admin passes all; others need a role-table entry; accounts endpoints are handled separately | Pass (10 tests) |
| Audit log and deletion processing: SUPERADMIN + ADMIN only; own-data endpoints for every role (3 new tests) | Pass |
| Menu per role, saved tab lists and aliases (holidays → leave, mess → inventory) | Pass (16 tests) |
| Every sub-page has an endpoint guard (typed URLs give 403) | Code review of `router.tsx`: pass |
| School isolation: admin screens send the user's own school; the super admin uses the school picker | Code review: pass. **The backend is the real control; not tested live.** |
| Backend isolation gaps found (documented, not fixed): `student_att_by_std_div` ignores school; `school_notice/retrieveAll` shows all schools to school users; usage rows have no school; `fee-history` open to students | Reported in batch notes |

## 6. Responsive UI tests
- Phone previews at 390 px: **16 screen states**. Each full-page screenshot's width was checked to be 390 px.
- **Bug found in batch 7:** the student dashboard was 483 px wide (long homework text in a list card).
  - Fixed with `min-w-0` on list cards and truncated text, then re-checked: 390 px.
- Desktop previews at 1280–1366 px for all other screens.
- Tablet widths were not previewed separately. The layouts use the same breakpoints (sm / lg / xl).

## 7. Build tests
| Command (brief) | What I ran | Result |
|---|---|---|
| `npm install` | — | **Blocked** (no network). No `package-lock.json` yet. |
| `npx tsc --noEmit` | TypeScript 5 with the project's strict settings and my React / router type stubs | **0 errors** (79 "implicit any" notes come from the stubs only) |
| `npm run lint` | — | **Blocked** (ESLint plugins can't be installed) |
| `npm run build` | esbuild bundle of `src/main.tsx` with code splitting | **OK**, 177 chunks. Vite itself not run. |
| `npm test` | Node runner with a Vitest shim, file by file | **127 / 127** (24 files). The 2 Testing-Library files can't build here. |

## 8. Failed and blocked cases, and how to run the blocked ones
**Failed:** none open. During this batch:
- 2 tests failed after changes and were fixed: the batch number test, and the media URL test (caused by the new env fallback).
- 1 layout bug was found and fixed.

**Blocked**, with how to unblock each:
1. **Build chain:** run `npm install && npx tsc --noEmit -p tsconfig.app.json && npm run lint && npm test && npm run build`, and send me the output.
2. **Live tests:**
   - Use a **test** backend (never production) with `DEBUG=False`, the batch 7 backend migrations and CORS set for the panel.
   - Create one account per role in a test school, plus a second test school for isolation checks.
   - Run workflows 1–8 in §2.
   - For isolation: sign in as the admin of school A and try school B's ids in a typed URL, e.g. `/students/<id of B>`. Expect 403 / 404.
   - Check the audit log for each step.
3. **Optional `npm run smoke`** (from the plan): not written, because it needs your backend address and test credentials.

## 9. Known issues at release
These are backend issues, documented and not changed:
- **Attendance:** `retrieve_attendance` 500.
- **Fees:** the fee PDF template is missing; `installment/all` is broken; fee totals are not updated on edit; no overpayment check.
- **College:** `Department/update` 500.
- **Library:** returns don't restore copies.
- **Mess:** `DayMenu.day` is unique across schools.
- **Notices:** a full edit duplicates the notice.
- **Leave:** a teacher can change their own leave status through `leave_app/update/` (not exposed).
- **Trust list:** `school/trust_list/` is not in the GitHub backend.

See `PROJECT_COMPLETION_REPORT.md` §4.
