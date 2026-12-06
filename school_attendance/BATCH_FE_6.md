# Frontend batch 6: transport, library, inventory, mess, front office, communication and college

This is batch 6 of the 7-batch plan. The Django backend was not changed. I checked every screen against `bus/`, `library/`, `items/`, `school_profile/` (notices, visitors, tours, donations), `superuser/`, `update_app/`, `school_contact_us/`, `school_emergency_numbers/`, `college/` and `accounts/access_policy.py` at backend commit **0dbbd5e** (the latest on GitHub on 30 Nov 2026). There is no mock data, no invented endpoint, no simulated location and no simulated message delivery.

Batches 1–5 are unchanged apart from the shared files in §2. The **trust list fix is kept**: `schoolsApi.listTrusts()` and `useTrusts` are untouched. Note that `school/trust_list/` is still **not** in the GitHub backend (0dbbd5e), so it only works with your local backend copy.

**How much the backend supports.** Several requested features have no backend at all. These were **not built**, because no frontend-only workflows were allowed:
- Mess: meal registration, meal attendance, subscriptions, charges, payments, expenses.
- In-app notifications: read / unread, mark as read, the navbar dropdown.
- Messaging: messages, SMS, e-mail, delivery status.
- Front office: enquiry follow-ups, appointments, correspondence, call logs, complaints, gate passes.
- Inventory: categories, units, suppliers, minimum levels, allocations, valuation.
- Transport: per-student stops and transport fees.
- College: everything except departments.

§7 lists each one.

## 1. Completed screens

### 1.1 Transport (`/transport`)
| Screen | What it does |
|---|---|
| Vehicles | List with drivers, routes and **students / seats** (from `StudentProfile.bus`), search. Create, edit and delete (soft delete) for admins. Fields: number, type, seats (at least 1), owner, transport company, RC book, insurance and chassis numbers. A duplicate vehicle number is refused in the form (the backend has no unique rule). |
| Drivers | Driver profiles: name, phone, licence, alternate contact, gender, blood group, joining date, PAN, address, photo, vehicles. **Login:** an optional username and password create the DRIVER account through the backend's own account link; there is no second user system. Duplicate phone or licence numbers are refused in the form (the backend's checks are commented out). |
| Routes & stops | Routes with vehicle, pick-up and drop times. An overlap with another route of the same vehicle is warned before sending, and the backend refuses it too. Each route has ordered stops (name, order, latitude, longitude) with create, edit and delete. |
| Students | Every student with their vehicle. Filter by class or vehicle; assign or remove a vehicle (`student_update` with `bus`). Seats left are shown per vehicle. |
| Bus location | The last position each driver shared, polled every 20 s. It shows Live (≤ 10 min) or Not live and opens in OpenStreetMap. Positions come only from drivers. |
| Driver attendance | Every driver's check-in / check-out for a date. |
| **Driver portal** (DRIVER login) | Today's attendance (selfie check-in / out; the server matches the face), own vehicles with route and stops, **Share my location** (browser GPS, sent every 15 s while the page is open, stops on request or on error), attendance history. |
| **My transport** (STUDENT login) | The student's vehicle, its route and stops, and the last position shared by its driver (refreshes every 30 s). |

### 1.2 Library (`/library`)
| Screen | What it does |
|---|---|
| Books | Catalogue with category, availability badge (available / total), search and category filter. Staff can add, edit and delete. Students see the catalogue read-only. |
| Issue & return | **Issue books:** borrower type (student / teacher / parent / other), borrower, one or more books and due date. Only books with a copy left can be chosen, and availability is re-read just before sending. **Return:** return date and an optional fine typed by staff. **Change due date** (renewal), delete record. Filters: not returned / overdue / returned, borrower type, search. Overdue rows show the days late. |
| Reports | Totals (titles, copies, available, issued, overdue), an overdue list and borrowing history per student and per teacher. All are counted from the complete book and issue lists. |
| Categories | Create, rename, delete. |

### 1.3 Inventory (`/inventory`)
| Screen | What it does |
|---|---|
| Stock | Month picker. Each item shows the backend's balance for the month, with cards for items, items with stock and out of stock. Actions per item: **Stock in** (whole numbers, the backend rule), **Use** and **Waste** (kg or g; refused when the stock is too low, both in the form and by the server), and **Adjust**, which sets the balance (admins and staff, `item_update`). The **Stock PDF** for the month comes from the server. |
| Items | Item names. Create and rename; duplicate names are refused by the backend. |
| Usage | Today's usage, and the monthly usage total per item. |

### 1.4 Mess (`/mess`)
- Weekly menu, Monday to Saturday, in English and Hindi, with today highlighted.
- Staff can create or edit each day. Students and teachers see it read-only.

### 1.5 Front office (`/front-office`)
| Screen | What it does |
|---|---|
| Visitors | Register (name, contact, purpose, person to meet, time in, ID proof, remarks). **Check out** records the time out, which must be after the time in. Date range, "still inside" filter, search, and the visitor history list. |
| Staff tours | Official trips: teacher, role, purpose, place, date, out time, expected return. **Mark returned** records the actual return time. Teachers see and record their own. |
| Donations | Donation register (admins): donor, type, details, estimated value, received by. |
| School contact | The school's contact card (logo, address, phone, e-mail, website, social links) and help-line numbers (format `+91 9876543210`). |
| Enquiries | Already in **Admissions → Brochure enquiries** (batch 3); no duplicate screen. |

### 1.6 Communication (`/communication`)
| Screen | What it does |
|---|---|
| School notices (admins, staff) | List with audience badges, attachment link and search. **Create:** title, message, attachment, and an audience of Everyone, All students, All teachers, Parents, Selected teachers or Selected students (with a picker). **Edit** title, message and file. **Unpublish / publish**. |
| My notices (students, teachers) | Notices for everyone, for their group, or chosen for them. |
| Notices to schools / From the platform | The super admin writes notices to one or more schools; school users see the ones sent to their school. |
| Teacher reporting (super admin) | Reporting requests, filtered by status; approve or reject with remarks (§7, C3). |
| App versions (super admin) | Saves the teacher, student and driver app update flags per school. |

### 1.7 College (`/college`)
- **Departments:** list with summary cards.
- **Create** (super admin only, the backend rule).

That is all the `college` app has (§7, K1).

## 2. New and modified files

**New (44):**
```
src/api/transport.ts  library.ts  library.test.ts  inventory.ts  office.ts  communication.ts  college.ts
src/components/data/ConfirmIconButton.tsx
src/pages/attendance/SelfieModal.tsx                    shared selfie check-in dialog (driver portal)
src/pages/transport/  VehiclesPage, DriversPage, RoutesPage, StudentTransportPage, LiveLocationPage,
                      DriverAttendancePage, DriverPortal, MyTransport, TransportBits, useTransport.ts
src/pages/library/    BooksPage, IssuesPage, ReportsPage, CategoriesPage, LibraryBits, useLibrary.ts
src/pages/inventory/  StockPage, ItemsPage, UsagePage, InventoryBits, stockRules.ts (+ .test.ts)
src/pages/mess/       MessMenuPage
src/pages/office/     VisitorsPage, ToursPage, DonationsPage, ContactPage, OfficeBits
src/pages/communication/ NoticesPage, PlatformNoticesPage, ReportingPage, AppVersionsPage, CommunicationBits
src/pages/college/    CollegePage
BATCH_FE_6.md
```
**Modified (5):**
| File | Change |
|---|---|
| `src/config/navigation.ts` | `CURRENT_BATCH = 6`. Transport (also for students and drivers), Library, Inventory, Mess menu, Front office, Communication and College are now live. Alias `mess → inventory` for saved tab lists. |
| `src/config/navigation.test.ts` | Batch 6 menu tests |
| `src/router.tsx` | Batch 6 screens and sub-routes, each guarded by its endpoint |
| `src/components/data/index.ts` | Exports `ConfirmIconButton` |
| `FRONTEND_PLAN.md` | Batch 6 marked delivered |

## 3. API coverage report
All endpoints are `POST` with JSON unless marked *multipart*. The base is `/api/v1/`.

Every connected endpoint is **Implemented but not integration-tested**: it is wired to its screen and checked here with sample replies, not against a running backend. Roles use the backend groups:
- **ADMINS** = super admin + admin
- **STAFF_READ** = ADMINS + teacher + staff
- **SCHOOL_ALL_READ** = STAFF_READ + student
- **EVERYONE_READ** = SCHOOL_ALL_READ + driver
- **STAFF_WRITE** = ADMINS + staff
- **TEACHER_WRITE** = ADMINS + teacher
- **DRIVER_WRITE** = ADMINS + driver

### 3.1 Transport (`school_bus/`)
| Endpoint | Roles | Request | Response used | Screen | Status |
|---|---|---|---|---|---|
| `bus_retrieveAll_by_school/` | STAFF_READ | `school_id` | `data: Bus[]` | Vehicles, Students, Bus location | Implemented, not integration-tested |
| `bus_create/` | ADMINS | `school, bus_number, capacity, vehicle_type, owner, tranport_name, rcbook_no, insurance_no, Chassis_no` | `data: Bus` | Vehicles | Implemented, not integration-tested |
| `bus_update/` | ADMINS | same + `id` (partial) | `data: Bus` | Vehicles | Implemented, not integration-tested |
| `bus_delete/` | ADMINS | `bus_id` | `msg` | Vehicles | Implemented, not integration-tested |
| `bus_retrieve/` | EVERYONE_READ | `id` | `data: Bus` | My transport | Implemented, not integration-tested |
| `driver_retrieveAll_by_school/` | STAFF_READ | `school_id` | `data: Driver[]` | Drivers, Vehicles | Implemented, not integration-tested |
| `driver_create/` | ADMINS | JSON: `school, name, phone, license_number, assigned_buses[], …, username?, password?` | `data: Driver` | Drivers | Implemented, not integration-tested |
| `driver_update/` | ADMINS | JSON as above + `id`; photo: *multipart* `id, school, profile_photo` | `data: Driver` | Drivers | Implemented, not integration-tested (T2, T3) |
| `driver_delete/` | ADMINS | `id` | `msg` | Drivers | Implemented, not integration-tested |
| `driver_retrieve/` | EVERYONE_READ | `id` | `data: Driver` | Driver portal | Implemented, not integration-tested |
| `driver_buses/` | EVERYONE_READ | `driver_id` | `data: [{id, bus_number, route_id, route_name}]` (404 = none) | Driver portal | Implemented, not integration-tested |
| `route_retrieveAll/` | EVERYONE_READ | `school_id` | `data: Route[]` | Routes, Driver portal, My transport | Implemented, not integration-tested |
| `route_create/`, `route_update/` | ADMINS | `school, route_name, bus, pickup_time, drop_time` (+ `id`) | `data: Route` | Routes | Implemented, not integration-tested |
| `route_delete/` | ADMINS | `id` | `msg` | Routes | Implemented, not integration-tested |
| `busstop_retrieveAll/` | EVERYONE_READ | `school_id` | `data: BusStop[]` | Routes, Driver portal, My transport | Implemented, not integration-tested |
| `busstop_create/`, `busstop_update/`, `busstop_delete/` | ADMINS | `school, route, name, stop_order, latitude, longitude` (+ `id`) / `id` | `data: BusStop` | Routes | Implemented, not integration-tested |
| `buslocation_create/` | DRIVER_WRITE | `bus, latitude, longitude` | `data: BusLocation` (one row per bus, updated) | Driver portal (share location) | Implemented, not integration-tested |
| `buslocation_retrieve_busid/` | EVERYONE_READ | `id` (bus) | `data: BusLocation` (404 = none) | Bus location, My transport | Implemented, not integration-tested |
| `driver_atte_create/` *multipart* | DRIVER_WRITE | `date, photo, user?, location?` | `data` | Driver portal | Implemented, not integration-tested |
| `driver_atte_update/` *multipart* | DRIVER_WRITE | `date, out_photo, out_time, user?` | `data` | Driver portal | Implemented, not integration-tested |
| `driver_atte_retrive_by_date/`, `driver_atte_retrive_by_month/` | EVERYONE_READ | `user, date` / `user, month` | record(s) | Driver portal | Implemented, not integration-tested |
| `driver_attendance_filter/` | STAFF_READ | `{filters: {date, user__school}}` | `data: DriverAttendance[]` | Driver attendance | Implemented, not integration-tested |
| `route_filter/` | STAFF_READ | n/a | n/a | used only as the route guard for Routes & stops | Implemented (guard) |
| `student_prof/student_filter/`, `student_update/` | STAFF_READ / ADMINS | `{filters: {school}}` / `{id, bus}` | students | Student transport | Implemented, not integration-tested |
| `bus_filter/`, `driver_filter/`, `busstop_filter/`, `busstop_retrieve/`, `buslocation_retrieve/`, `buslocation_update/`, `buslocation_filter/`, `buslocation_retrieveAll_by_school/` | various | | | not needed: full lists are loaded once | Not used (duplicates of the lists above) |
| `buslocation_delete/` | ADMINS | | | not offered (positions are the drivers') | Not used |
| `driver_login/` | not in policy | | | the app uses `/auth/login/` | Permission restricted (old login) |

### 3.2 Library (`library/`)
| Endpoint | Roles | Request | Response used | Screen | Status |
|---|---|---|---|---|---|
| `category/get-by-school/` | STAFF_READ | `school_id` | `data: Category[]` | Categories, Books | Implemented, not integration-tested |
| `category/create/`, `update/`, `delete/` | STAFF_WRITE | `school, name` / `id, name` / `id` | `data` | Categories | Implemented, not integration-tested |
| `book/get-by-school/` | SCHOOL_ALL_READ | `school_id` | `data: Book[]` | Books, Issue, Reports | Implemented, not integration-tested |
| `book/create/`, `book/update/`, `book/delete/` | STAFF_WRITE | `school, title, author, isbn, category, subject?, publisher, edition, language, price, total_copies, available_copies` (+ `id`) | `data: Book` | Books | Implemented, not integration-tested |
| `issue/get-by-school/` | STAFF_READ | `school_id` | `data: Issue[]` (active) | Issue & return, Reports | Implemented, not integration-tested |
| `issue/create/` | STAFF_WRITE | `school, member_type, student? / teacher? / name?, books[], due_date` | `data: Issue` | Issue & return | Implemented, not integration-tested (L1) |
| `issue/update/` | STAFF_WRITE | `id, return_date?, fine?, due_date?` | `data: Issue` | Return, change due date | Implemented, not integration-tested (L2) |
| `issue/delete/` | STAFF_WRITE | `id` | `message` | Issue & return | Implemented, not integration-tested |
| `issue_filter/` | STAFF_READ | `{filters}` | `data` | API function only | Not connected (full list used) |
| `category/get-by-id/`, `book/get-by-id/`, `issue/get-by-id/`, `book/filter/` | | | | not needed | Not used |

### 3.3 Inventory and mess (`item/`)
| Endpoint | Roles | Request | Response used | Screen | Status |
|---|---|---|---|---|---|
| `items_name_retrieve/` | STAFF_READ | `school_id` | `data: [{id, name}]` | Items, Stock | Implemented, not integration-tested |
| `items_create/` | STAFF_WRITE | `school, name` | `data` | Items | Implemented, not integration-tested |
| `item_update/` | STAFF_WRITE | `id, name` (rename) or `id, name, month, year, quantity` (adjust) | `data` | Items, Stock (adjust) | Implemented, not integration-tested |
| `item_monthly_filter/` | STAFF_READ | `{filters: {month, year}}` | `data: MonthlyStock[]` | Stock | Implemented, not integration-tested |
| `stock_create/` | STAFF_WRITE | `id, month ("Nov"), year, quantity` (whole) | `data: {quantity}` | Stock (stock in) | Implemented, not integration-tested |
| `item_use/` | STAFF_WRITE | `id, quantity, unit (kg/g), used_date (DD-MM-YYYY), used_time, month, year` | `data: {remaining_quantity}` | Stock (use) | Implemented, not integration-tested |
| `waste_create/` | STAFF_WRITE | `id, quantity, unit, month, year` | `data: {remaining_main_stock}` | Stock (waste) | Implemented, not integration-tested |
| `item_used_data/`, `item_month_used_data/` | STAFF_READ | `{}` / `month (YYYY-MM)` | usage rows | Usage | Implemented, not integration-tested (I3) |
| `monthly_stock_pdf/` | STAFF_READ | `month (YYYY-MM)` | PDF | Stock | Implemented, not integration-tested (I2) |
| `Daymenu/retrieve_All/` | SCHOOL_ALL_READ | `school` | `data: DayMenu[]` | Mess menu | Implemented, not integration-tested |
| `Daymenu/create/`, `Daymenu/update/` | STAFF_WRITE | `school, day, english_menu, hindi_menu` (+ `id`) | `data` | Mess menu | Implemented, not integration-tested (M1) |
| `items_retrive/`, `stock_retrieve/`, `item_filter/`, `Daymenu/retrieve/` | | | | covered by the calls above | Not used |

### 3.4 Front office (`school/`, `school_contact_us/`, `school_help/`)
| Endpoint | Roles | Request | Response used | Screen | Status |
|---|---|---|---|---|---|
| `school/visitor/list/` | STAFF_READ | `school` | visitors | Visitors | Implemented, not integration-tested |
| `school/visitor/create/`, `update/` | STAFF_WRITE | `school, full_name, contact_number, email, address, purpose_of_visit, visiting_person, time_in, id_proof_type, id_proof_number, remarks` (+ `id`, `time_out`) | visitor | Visitors (register, check out) | Implemented, not integration-tested |
| `school/tour-list/`, `tour-list-teacher/` | STAFF_READ | `school` / `school, teacher` | tours | Staff tours | Implemented, not integration-tested |
| `school/tour-create/`, `tour-update/` | TEACHER_WRITE | `school, teacher, role, purpose_of_tour, location, tour_date, time_out, expected_return_time, …` (+ `id`, `actual_return_time`) | tour | Staff tours | Implemented, not integration-tested |
| `school/donation/list/`, `create/`, `update/` | ADMINS | `school` / `school, donor_name, donation_type, donation_details, estimated_value, received_by, …` | donations | Donations | Implemented, not integration-tested |
| `school_contact_us/contact_us_retrieve/` | public (AllowAny view) | `school_id` | contact | School contact | Implemented, not integration-tested |
| `school_contact_us/contact_us_create/`, `update/` *multipart* | ADMINS | `school, school_name, phone_no, address, email, website, social links, school_logo?` | contact | School contact | Implemented, not integration-tested |
| `school_help/help_num_retrive/` | SCHOOL_ALL_READ | `school_id` | numbers | School contact | Implemented, not integration-tested |
| `school_help/help_num_create/`, `update/`, `delete/` | ADMINS | `school_id, phone_number` / `phone_id, phone_number` / `phone_id` | number | School contact | Implemented, not integration-tested |
| `school/visitor/retrieve/`, `visitor/filter/`, `tour-retrieve/`, `tour-filter/`, `donation/retrieve/`, `contact_us_delete/` | | | | full lists used; contact card is edited, not deleted | Not used |

### 3.5 Communication (`school/notice/`, `superuser/`, `update_app/`)
| Endpoint | Roles | Request | Response used | Screen | Status |
|---|---|---|---|---|---|
| `school/notice/list/` | STAFF_READ | `school` | notices | School notices | Implemented, not integration-tested |
| `school/notice/create/` *multipart* | ADMINS | `school, title, message, audience, teachers[]?, students[]?, file?` | notice | School notices | Implemented, not integration-tested |
| `school/notice/update/` *multipart* | ADMINS | `id, school, title, message, file?` (no audience, C1) or `id, is_active` | notice | Edit, unpublish | Implemented, not integration-tested (C1) |
| `school/notice/retrive_id/` | SCHOOL_ALL_READ | `student_id` or `teacher_id` | `Notice[]` | My notices | Implemented, not integration-tested |
| `superuser/school_notice/retrieveAll/` | SCHOOL_ALL_READ | `{}` | all platform notices | Notices to schools (super admin only) | Implemented, not integration-tested (C2) |
| `superuser/school_notice/retrieve/` | SCHOOL_ALL_READ | `school` | notices for the school (404 = none) | From the platform | Implemented, not integration-tested |
| `superuser/school_notice/create/`, `update/` *multipart* | SUPERADMIN | `title, message, school[], file?` (+ `id`) | notice | Notices to schools | Implemented, not integration-tested |
| `superuser/school_notice/delete/` | SUPERADMIN | `id` | `msg` | Notices to schools | Implemented, not integration-tested |
| `superuser/Treporting-retrieveAll/` | SUPERADMIN | `{}` | requests | Teacher reporting | Implemented, not integration-tested |
| `superuser/Treporting-request/update/` | SUPERADMIN (not listed in the policy; the super admin passes every check) | `id, status, remarks` | request | Teacher reporting | Implemented, not integration-tested (C3) |
| `update_app/create/`, `create_student_update/`, `create_driver_update/` | SUPERADMIN | `school, version_code, is_force_update, mandatory_update, is_under_maintenance, clear_cache_version_code` | saved row | App versions | Implemented, not integration-tested |
| `update_app/get_force_update/`, `get_student_update/`, `get_driver_update/` | not in policy | | | for the mobile apps | Permission restricted (C4) |
| `superuser/send_notification/` | ADMINS | `token, title, body` | FCM id | none: needs a raw device token | Backend incomplete for web (C5) |
| `update_app/save-fcm-token/` | EVERYONE | | | mobile apps only | Not used (no web push) |
| `school/notice/get/`, `getByRole/`, `filter/`, `school_notice/retrieveId/`, `Treporting-request/retrieve/` | | | | full lists used | Not used |
| `superuser/superadmin/*` | not in policy | | | old super admin login / profile | Permission restricted |

### 3.6 College (`college/`)
| Endpoint | Roles | Request | Response used | Screen | Status |
|---|---|---|---|---|---|
| `Department/retriveAll/` | STAFF_READ | `school` | `Department[]` | College | Implemented, not integration-tested |
| `Department/save/` | SUPERADMIN | `school, name, code, description, is_active` | `data` | College | Implemented, not integration-tested |
| `Department/update/` | SUPERADMIN | | | none | **Backend incomplete** (K2) |
| `Department/retrive/` | STAFF_READ | `id` | | not needed | Not used |
| courses, programmes, semesters, sessions, faculty, students, admissions, subjects, timetable, attendance, exams, marks, results, fees, reports | | | | | **Backend unavailable** (K1) |

## 4. Role-wise access
Menus, routes and buttons follow `accessPolicy.ts`, and the school comes from the login (super admin: the school picker). Each sub-page is guarded by its own endpoint, so a typed URL gets the 403 page.

| Feature | Super admin / Admin | Teacher | Staff | Student | Driver |
|---|---|---|---|---|---|
| Vehicles, drivers, routes, stops (edit) | ✓ | view | view | – | – |
| Student transport | ✓ assign | view | view | own (My transport) | – |
| Bus location | ✓ | ✓ | ✓ | own vehicle | shares own |
| Driver attendance | ✓ | ✓ | ✓ | – | own (portal) |
| Library books | ✓ | view | ✓ | catalogue | – |
| Issue / return, categories | ✓ | view | ✓ | – | – |
| Inventory (stock in, use, waste, adjust, PDF) | ✓ | view | ✓ | – | – |
| Mess menu | ✓ edit | view | ✓ edit | view | – |
| Visitors | ✓ | view | ✓ | – | – |
| Staff tours | ✓ | own | view | – | – |
| Donations | ✓ | – | – | – | – |
| School contact, help numbers | ✓ edit | view | view | – | – |
| School notices | ✓ write | own (My notices) | view | own (My notices) | – |
| Notices to schools | super admin writes; admins read | read | read | read | – |
| Teacher reporting, app versions | super admin | – | – | – | – |
| College departments | super admin creates; admins view | view | view | – | – |

## 5. Install and run
```bash
npm install            # no new packages in this batch
npm run dev
npm run typecheck && npm run lint && npm test && npm run build
```
Location sharing and selfies need **https** (or localhost).

## 6. Checks run here
These are build and logic checks in my sandbox. **No screen was tested against a running backend.**

| Check | Result |
|---|---|
| TypeScript strict type check (with my type stubs) | **0 errors.** The only messages are 76 "implicit any" notes on event handlers, caused by the stubs; the real React types remove them. |
| esbuild bundle of `src/main.tsx` | **OK**. No file names differ only by case. |
| Logic tests in Node (23 files, one at a time) | **117 / 117 pass.** 12 are new: library issue states and overdue days, stock quantity rules, and batch 6 menus and roles, including drivers, students and saved tab lists. |
| Tailwind 4 compile | **OK** |
| Chromium preview, 19 screens with sample API replies (desktop and 390 px) | **No runtime errors.** Reviewed: vehicles, routes and stops, student transport, bus location, driver portal (mobile), My transport (student), drivers, books (admin and student), issue & return, issue form, library reports, stock, mess menu, visitors, school notices, my notices (mobile), school contact, college. |

**Not run here:** `npm run lint` (the ESLint plugins can't be installed in my sandbox), the two Testing-Library component tests, `vite build`, and any backend integration.

**Please run** `npm run typecheck && npm run lint && npm test && npm run build` and send me the output.

## 7. Missing APIs and backend issues (not changed; for your decision)

### Transport
- **T1. No per-student stop, pick-up / drop point or transport fee.** A student has only `bus`. Their route is the route(s) of that bus.
- **T2. `driver_create` / `driver_update` read `assigned_buses` with `.get()`.** In a multipart form they would read one value and split it into digits. The frontend therefore sends the driver as JSON and the photo in a second, photo-only request.
- **T3. `driver_update` can't remove every vehicle** (an empty list is ignored). It also always overwrites `school` with the request value, so the frontend always sends it.
- **T4. No unique rule** for vehicle numbers, driver phone or licence (the duplicate checks are commented out). The forms check within the school.
- **T5. No trip status and no student pick-up / drop attendance** for drivers. The driver has no student list endpoint either.
- **T6. Live location is "last position sent".** There is no WebSocket and no history (one row per bus), so pages poll.

### Library
- **L1. `issue/create` lowers `available_copies` without checking.** With 0 copies the save fails after the issue row is created. The form offers only books with copies left and re-checks just before sending.
- **L2. Returning (`return_date`) does not add the copies back.** Staff can correct "available copies" on the book. No fine is calculated; staff type it.
- **L3. Students can't list their own issues** (`issue/get-by-school` and `issue_filter` are staff-only), so students get the catalogue only.

### Inventory and mess
- **I1. No categories, units table, suppliers, storage locations, minimum levels, prices, valuation, departments or allocations.** Not built; low stock means "0 left".
- **I2. The stock PDF subtracts usage and waste again** from a balance they were already taken from, so its "balance" column is understated.
- **I3. Usage rows are saved without a school**, and `item_used_data` / `item_month_used_data` don't filter by school. The page keeps only this school's items.
- **I4. Item names are unique across all schools** (case-insensitive check without the school).
- **M1. `DayMenu.day` is unique across the whole database,** so only one school can have a Monday menu. A second school's create fails.
- **M2. No meal registration, meal attendance, subscriptions, charges, payments, expenses or food reports.** Not built.

### Front office
- **F1. No visitor photo field.**
- **F2. Enquiry follow-ups:** brochure enquiries (batch 3) have only a status. There is no follow-up date, history, source or conversion link.
- **F3. No appointments, correspondence, call logs, complaints, gate passes, student entry/exit or dispatch registers.** Not built.

### Communication
- **C1. `school/notice/update/` saves a duplicate notice** when the request holds title, message and audience (it first runs a create). The edit form never sends the audience. Unpublish sends only `id, is_active`.
- **C2. `superuser/school_notice/retrieveAll/` is readable by every school user** and returns all schools' notices. The frontend uses it only for the super admin.
- **C3. `superuser/Treporting-request/update/` is not listed in `access_policy.py`.** It still works for the super admin, who passes every policy check (corrected in batch 7; the first batch 6 note said it was refused for everyone). Listing it would keep the policy file complete.
- **C4. The `update_app/get_*` endpoints are not in the policy** (mobile apps). There is no read for the super admin either, so the App versions form starts empty.
- **C5. No in-app notifications** (no model, no read/unread, no count). **No messaging, SMS or e-mail.** Push goes only to mobile devices with a saved FCM token, and `send_notification` needs that raw token. The navbar notification dropdown, message history and delivery status are **not built**.

### College
- **K1. The `college` app has one model, `Department`.** Courses, programmes, semesters, sessions, faculty, college students and admissions, subjects, timetable, attendance, exams, marks, results, fees and reports don't exist.
- **K2. `Department/update/` always fails:** the view needs a `pk` argument that the URL doesn't pass (500). Departments can't be edited.
- **K3. Department `name` and `code` are unique across all schools.**

## 8. Known limitations
- Lists are loaded in full (the backend list views have no paging here) and filtered in the browser. Very large registers may want server paging later.
- Location sharing works only while the driver portal is open in the browser (no background service).
- The batch 5 teacher check-in dialog and the new shared `SelfieModal` are separate copies. The batch 5 file was left untouched to avoid changing tested behaviour.
- ESLint and the component tests still need to run on your machine.

## 9. Pending
- **Batch 7:** admin privacy queue, audit log, final dashboard data, full regression, responsive review, deployment. **Not started; waiting for your approval.**
- **Backend decisions:** items T1–T6, L1–L3, I1–I4, M1–M2, F1–F3, C1–C5 and K1–K3 above. Any of them can be wired in once the backend supports it.
