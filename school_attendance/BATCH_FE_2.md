# Frontend batch 2: super admin, school setup, masters, users

Extract the zip into the `school_frontend` folder and click **Replace**. It contains 55 new or changed files plus this note. The backend is unchanged and there are **no new npm packages**.

```bash
npm run typecheck && npm run lint && npm test && npm run build
npm run dev
```

## 1. Screens built

| Menu group | Screen | What you can do |
|---|---|---|
| Super admin | **Trusts** | List, search, view, create, edit (logos included), open any trust by ID |
| | **Schools** | Super admin: server-side search by name, filters (state, type, status), server pagination, view, create, edit, "work on this school". Admin: opens their own school |
| | School detail / form | All school fields in sections, dependent State → District → Taluka, trust picker that fills the printed trust name, logo and certificate upload, sticky save bar |
| | **School admins** | Super admin: all schools (filter by school, search username, pagination), create, edit, set password. Admin: own school, edit own account only |
| School setup | **Academic years** | List, create, edit, set current (with confirmation), soft delete (with confirmation), current-year banner |
| | **Time master** | One entry per weekday: day start and end, active flag, period list editor (add, remove, ordered, end-after-start checks) |
| | **Periods**, **Break times** | List, create, edit, time checks |
| | **Leave policies** | Per role: sick, casual and paid days, carry forward and its limit |
| | **Role & tab access** | Pick modules per role (Teacher, Staff, Student, Driver); keeps tab names used by the mobile apps |
| Masters | **States, Districts, Talukas** | List (with state and district filters), create, edit, delete (confirm, soft delete). Taluka form: dependent State → District dropdowns |
| | **Castes, Religions, Categories** | Per school: list, create, edit, deactivate (confirm) |
| User management | **Create login** | Role-aware form: super admin any role; admin teacher, student, staff or driver of own school, linked to a profile that has no login yet (searchable picker) |
| | **Password reset** | Admin reset by username (server checks who may reset whom) |
| | **Role access** | Read-only matrix of the backend role table: modules × roles, with action counts |

**Navbar:** the super admin now has a searchable **school switcher**. Every school screen works on the chosen school, and the choice is remembered in this browser. Other roles always work on their own school.

## 2. New and changed files

**New:**
- `src/api/`: `lists.ts`, `schools.ts`, `setup.ts`, `masters.ts`, `users.ts`
- `src/auth/TabAccess.tsx`
- `src/school/`: `SchoolContext.ts`, `SchoolProvider.tsx`, `SchoolSwitcher.tsx`, `RequireSchool.tsx`
- `src/components/ui/`: `Combobox.tsx` (searchable dropdown), `FileInput.tsx`, `IconButton.tsx`
- `src/components/data/`: `CrudPage.tsx`, `TableCard.tsx`, `useClientTable.ts`
- `src/components/form/`: `EntityForm.tsx`, `EntityFormModal.tsx`
- `src/hooks/`: `useGeography.ts`, `useTrusts.ts`
- `src/pages/platform/*` (6), `src/pages/setup/*` (6), `src/pages/masters/*` (2), `src/pages/users/*` (3)
- Tests: `src/api/lists.test.ts`, `src/config/navigation.test.ts`

**Changed:**
- `App.tsx`: school and tab-access providers
- `router.tsx`: new routes
- `config/navigation.ts`: new menu groups, tab access, `CURRENT_BATCH`
- `layout/Navbar.tsx`: school switcher
- `layout/Sidebar.tsx`: tab access, school name
- `pages/DashboardPage.tsx`
- `auth/guards.tsx`: tab access
- `api/normalize.ts`: field errors wrapped in a list
- `components/data/DataTable.tsx`: mobile card grid
- `components/data/index.ts`, `components/ui/index.ts`
- `utils/format.ts`, `utils/validators.ts`
- Tests: `normalize.test.ts`, `permissions.test.ts`, `validators.test.ts`

## 3. API integration (checked in each app's urls.py, views.py, serializers.py and access_policy.py)

| Screen | Endpoints (all POST unless noted) | Notes |
|---|---|---|
| Trusts | `school/trust_create/`, `trust_update/` (multipart), `trust_retrive/` | No list endpoint (see §6) |
| Schools | `school/school_filter/` `{filters}` + `?page&page_size`, `school_retrive/` `{id}`, `school_create/` (multipart), `school_update/` (multipart only; `id`) | Create and update reply `data: [school]`; errors come as `errors: [{...}]` (handled) |
| School admins | `school/adm_filter/` `{filters:{school, username__icontains}}` + pagination, `adm_profile/` (create), `adm_update/` | Admin password: 8+ characters with letters and numbers |
| Academic years | `marksheet/year_retrieveAll/`, `year_create/`, `year_update/`, `year_delete/` (soft), `year_set_current/`, `year_current/` | The list has no school parameter: rows are filtered to the selected school |
| Time master / periods / breaks | `school/list\|create\|update/time-master/`, `…/period/`, `…/break-time/` | `school` required in every call; a 404 "no records" is shown as an empty list; rows filtered by school |
| Leave policies | `school/leave_policy_retriveAll/` `{school}`, `leave_policy_create/`, `leave_policy_update/` | Role values = teacher roles (used by the rollover) |
| Tab access | `school/role/retrieve/` `{role}`, `school/role/save/` `{role, allowed_tabs}` | |
| Geography | `state/state_*`, `state/distict_*`, `state/taluka_*` | Lists are public; deletes are soft |
| Caste / religion / category | `superuser/{cast\|religion\|category}/list\|create\|update/` | `school` required; list returns active rows only |
| Create login | `auth/register/`; pickers: `teacher_profile/teachers-by-school/`, `student_prof/student_retrieveall/`, `staff/staff/list/`, `school_bus/driver_retrieveAll_by_school/` | Only profiles with `user = null` are offered |
| Password reset | `auth/password/admin-reset/` `{username, new_password}` | |

## 4. Role-wise access (menus and buttons follow the backend table; the server still decides)

| Screen | Super admin | School admin | Teacher / staff / student / driver |
|---|---|---|---|
| Trusts | full | – | – |
| Schools | all schools, create, edit | own school: view, edit | – |
| School admins | all, create, edit | list own school, edit self | – |
| Academic years, time master, periods, breaks, leave policies | any school (via switcher) | own school | – |
| Role & tab access | yes | yes | – |
| States / districts / talukas | full | – | – |
| Castes / religions / categories | any school | own school | – |
| Create login | any role | teacher / student / staff / driver of own school | – |
| Password reset | anyone | teacher / student / staff / driver of own school | – |
| Role access matrix | yes | yes | – |

**Tab access:** when a role has a saved tab list containing web module names, that role's menu shows only those modules, plus dashboard, profile and privacy. It can hide modules but never add one the backend forbids. Super admin and admin menus are never limited, so nobody can lock themselves out.

## 5. Manual testing checklist
1. **Super admin:**
   - Schools: search, each filter, page size, next page
   - create a school with a wrong PIN or index number: errors appear under the fields (from the client and the server)
   - create a valid school with a logo
   - edit it and clear an optional field
   - "Work on this school": the switcher shows it
2. **Trusts:** create a trust (not yet linked to a school); it stays in the list in this browser. Open another trust by ID. Edit a logo.
3. **School admins:**
   - create an admin with a weak password: the server rule is shown
   - log in as that admin: Schools opens their own school only
   - School admins shows only that school, and only their own row has Edit
4. **As admin:** open `/platform/trusts` or `/masters/states`. Both should show the 403 page.
5. **Academic years:** create `2026-27`; it's stored as `2026-2027`. Make it current (banner updates). Delete a non-current year.
6. **Time master:**
   - add Monday with 7 periods, then edit it: the periods load into the editor
   - an end time before the start time shows an error
   - periods and breaks follow the same rule
7. **Leave policy:** add "Teacher". Then run the teacher rollover from the backend (or batch 4 later) to confirm the policy is used.
8. **Masters:**
   - Taluka form: picking a state lists only its districts
   - changing the state clears the district
   - delete asks for confirmation
   - castes: add, rename, deactivate
9. **Create login:**
   - admin: role list has only teacher, student, staff, driver
   - the profile picker lists only profiles without a login
   - after creating, that profile disappears from the picker
   - the new user can sign in
10. **Password reset:**
    - an admin resetting another school's user gets the server's 403 message
    - the user's old sessions end
11. **Tab access:**
    - tick only "Subjects & homework" for Teacher and save
    - log in as a teacher: the menu shows only that module plus the account items
    - "Remove limit" restores the full menu
12. **Responsive:** filters wrap on mobile, tables turn into cards, forms are single-column, the school form's save bar stays visible.
13. **Batch 1 regression:** login, refresh, logout, profile, privacy pages.

## 6. Missing APIs and backend issues (reported, not changed)
1. **Branch management:** the `BranchMaster` model exists but has **no URLs or views**, so there's no Branch screen.
2. **Trust list:** there's no list endpoint. Trusts are found through schools, plus a local list of trusts created or opened in this browser. `GET trusts` or `school/trust_retriveAll/` would fix this.
3. **No delete endpoints** for trusts, schools, admins, time master, periods, breaks or leave policies. Only "inactive" flags exist where the model has them. Masters use soft deletes.
4. **Time master breaks:** `TimeMasterSerializer.break_time` is read-only, so breaks can't be linked to a weekday through the API.
5. **List views ignore school:**
   - `year_retrieveAll`, `list/time-master`, `list/period`, `list/break-time` and `staff/list` return every school's rows to the super admin; the frontend filters them.
   - The `time_master` filter in the period and break lists refers to a field the models don't have.
6. **List views answer 404 when empty** (periods, breaks, time master, teachers, drivers). The frontend treats this as an empty list.
7. **RoleTabAccess:** `role` is unique across all schools, so tab access is global, not per school. An admin of one school changes it for all schools, and saving a role first created by another school may fail.
8. **`school/adm_update/`** returns serializer errors at the top level, without `status`. This is handled.
9. **Inactive castes, religions and categories** can't be listed (the list returns active rows only), so they can't be re-activated from the app.
10. **No user list or search endpoint:** password reset works by username. A users list would allow picking from a table.

## 7. Checks run here, and checks I couldn't run

| Check | Result |
|---|---|
| TypeScript strict on all 108 app files, with stand-in types for React / Router / Lucide | **Passes** (the only messages are stand-in event-parameter types) |
| esbuild bundle of the whole app | **Passes** |
| Logic tests (normalize, validators, jwt, permissions, client, lists, navigation) | **42/42 pass** in Node |
| Tailwind compile | **Passes** |
| Chromium render of 12 batch 2 screens, desktop and mobile, with sample replies served by the test browser | **Renders without errors**; I checked the layouts and fixed the school form's save bar |
| Component tests with jsdom, ESLint, real `tsc` / `vite build` | **Not run** (packages unavailable here) |
| Against your backend | **Not run.** Use the checklist above. |
