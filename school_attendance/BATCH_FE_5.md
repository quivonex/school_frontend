# Frontend batch 5: attendance, leave, holiday calendar and fees

This is batch 5 of the 7-batch plan. The Django backend was not changed. Every screen calls real endpoints, and I checked each one against `student_attendance/`, `teach_atte/`, `teachar_student_leave_app/`, `school_leave_calendar/`, `feeStucture/` (views, serializers, models) and `accounts/access_policy.py`. There is no mock data or invented endpoint, and no payment gateway.

Batches 1–4 are unchanged apart from the shared files listed in §2. The **trust list fix is kept** (§1.6).

## 1. Completed screens

### 1.1 Student attendance (`/attendance/students`)
The backend has **no status field and no manual marking**. A student is marked only by face recognition on a class photo. The first photo of the day sets the in-time; a photo taken more than one minute later sets the out-time. Reports count a day as **present only when both times exist**. The screens follow these rules and add no extra statuses.

| Screen | What it does |
|---|---|
| Daily (staff) | Pick year, class and date (up to today). Every student of the class is listed with in-time, out-time and a status: **Present** (in and out), **In only**, or **Absent** (no record). The summary cards count over the whole class, because the student list and the day's records are both loaded in full. Sundays and holidays from the holiday calendar show a notice. |
| Mark with class photo | Teachers and admins only (`mark_attendance`). You can open the camera (rear camera) or choose a photo. The camera is requested **only when you click "Open camera"**, and a denial shows a clear message with the file fallback. The upload goes to the backend, which matches faces. The result lists the students it recognised. Nothing is marked unless the server accepts the photo, and the button is disabled while sending. |
| Monthly report | Pick a class, then a month or a date range (validated). One row per student with a coloured code per day (P / A / Sunday / holiday), present and absent days, and attendance %. The cards show class totals. **Download CSV** gives the full report. Clicking a row opens that student's history. |
| Student history | Pick a student and a month. Shows the summary, a Monday-first month calendar of codes, and the recorded in/out times. |
| My attendance (students) | The month list from `retrieve_attendance`. That endpoint currently fails on the server (§8, A3); the page then shows a warning and offers **Check a day**, which uses the class day summary. |

**Attendance %** = present ÷ (present + absent), rounded to one decimal. Sundays and paid holidays are excluded, as the backend counts them. Nothing is shown when there are no working days.

### 1.2 Teacher attendance (`/attendance/teachers`)
| Screen | What it does |
|---|---|
| Check in / out | A teacher sees today's record with a **Check in** or **Check out** button. The selfie is taken with the front camera, or chosen from a file. The server compares it with the profile photo and keeps the record only if they match; any error message is shown as returned. **Add my location** is optional: the browser asks for location only when you submit the check-in. If it is denied, check-in continues without it and says so. Admins can choose a teacher to mark at the office. |
| Daily (admin, staff) | Every teacher with check-in, check-out, location and status for one date. Search box; the counts cover all teachers. |
| Monthly report (admin, staff) | Codes per day for every teacher, including leave codes (SL / CL / PL), with %, totals and CSV. Clicking a row opens that teacher's history. |
| History | One teacher's records for a month. Teachers see only their own. |

STAFF users see the daily view (they can read but not mark).

### 1.3 Leave (`/leave`, `/leave/students`)
| Screen | What it does |
|---|---|
| My leave (teacher) | Balance cards (casual / sick / paid days left, from the teacher profile). **Apply for leave**: type, dates, reason. Days are counted inclusively, as the server counts them. The form refuses an end date before the start and more days than the balance shows. Below is the list of the teacher's applications with status. |
| Teacher leave (admin, staff) | All applications of the school. Filters: status (default **Pending**), teacher and a date range, plus search. Admins can **Approve** or **Reject**; reject asks for confirmation and says the days go back to the balance. Buttons are disabled while saving. A link opens Leave policies (batch 2). |
| My leave (student) | Apply (Sick / Casual, dates, reason) and see own applications. |
| Student leave (teacher, admin, staff) | Applications of the school's students with status, class and date filters. **Only the class teacher may decide** (backend rule). A teacher sees "Only my classes" by default and gets Approve / Reject only for their own classes. An admin decides on behalf of the class teacher. Where a class has no class teacher, the row says so. |

### 1.4 Holiday calendar (`/calendar`): new menu item
- Month view (Monday first) with previous / today / next. Paid holidays are rose, unpaid ones amber, school events sky blue, and Sundays grey.
- **Coming up** list: the next holidays and events together.
- Holiday table with search, type filter (paid / unpaid) and upcoming / past.
- Admins can add (also by clicking a free day), edit and delete (soft delete).
- The backend `month` field is filled with the month name of the start date.

### 1.5 Fees (`/fees`)
| Screen | What it does |
|---|---|
| Student fees (staff) | Pick year and class. `fee-history` returns every student of the class with their fee records and payments for that year, so the cards (students, collected, pending, records not fully paid) cover the whole class. Paid and pending amounts are the backend's `paying_amount` and `pending_fee`; nothing is recalculated. Search, CSV download. |
| Assign | Admins assign a fee structure of that standard and year. Structures already assigned to the student are not offered, and inactive students cannot be assigned. |
| Record a payment | Amount, date (not in the future), method (**offline** or **online**, the backend choices), transaction / receipt number and remark. The amount may not exceed the pending fee; the backend doesn't check this, so the form does. A transaction id already used in the class is refused. The server then recalculates paid, pending and status. |
| Details | Each fee record with totals and its payments. **Print receipt** per payment and **Statement** per record (§8, F1). **Edit payment** (admins) for payments with a unique transaction id; the amount is checked against pending plus the payment's own amount. |
| Fee structures | Heads per standard and year (tuition, exam, donation, books, notebooks, uniform, shoes, bus) with create and edit. The stored total is shown; a warning icon appears when it no longer matches the heads (§8, F2). |
| Collection report | Pick a year and click **Build report**. It loads `fee-history` for every class of the year (three at a time) and shows per-class and school totals. If any class fails, no school total is shown. CSV download. |
| My fees (students) | Own fee records with paid, pending, payments and printable receipts. |

### 1.6 Trust list fix: kept
- `schoolsApi.listTrusts()` calls `POST /api/v1/school/trust_list/` with body `{}`. It returns active trusts `{id, name, registration_number}`.
- `useTrusts` uses it, so a trust with no school appears in the School form's Trust dropdown.
- The Trusts page no longer says there is no list endpoint.
- **Please check:** the backend copy I have (commit 0dbbd5e) has no `trust_list` view, so I built to the contract you gave. Your versions of `src/api/schools.ts` and `src/hooks/useTrusts.ts` weren't sent to me. Please diff them against these files, and run `npm run sync-policy` so the policy file includes `school/trust_list/`.

## 2. New and modified files

**New (35):**
```
src/api/attendance.ts  leave.ts  leave.test.ts  fees.ts
src/pages/attendance/  StudentAttendancePage, MyAttendance, StudentAttendanceReportPage, StudentAttendanceHistoryPage,
                       TeacherAttendancePage, TeacherAttendanceDailyPage, TeacherAttendanceReportPage, TeacherAttendanceHistoryPage,
                       AttendanceBits, AttendanceReport, CameraCapture,
                       attendanceCodes.ts (+ .test.ts), devicePermissions.ts (+ .test.ts)
src/pages/leave/       TeacherLeavePage, StudentLeavePage, LeaveBits
src/pages/calendar/    HolidayCalendarPage, calendarUtils.ts (+ .test.ts)
src/pages/fees/        FeesPage, MyFees, FeeStructuresPage, FeeReportPage, FeeRecordDetails, FeeBits,
                       useYearIds.ts, feeUtils.ts (+ .test.ts)
BATCH_FE_5.md
```
**Modified (7):**
| File | Change |
|---|---|
| `src/api/schools.ts` | `TrustSummary` and `listTrusts()` (trust list fix) |
| `src/hooks/useTrusts.ts` | Uses `listTrusts()` (trust list fix) |
| `src/pages/platform/TrustsPage.tsx` | "No list endpoint" note removed |
| `src/config/navigation.ts` | `CURRENT_BATCH = 5`. New **Holiday calendar** item (`/calendar`). Leave item now covers `leave_app/` only. Student attendance also for students. Alias `holidays → leave`, so saved tab lists keep working. |
| `src/config/navigation.test.ts` | Batch 5 menu tests |
| `src/router.tsx` | Batch 5 screens and sub-routes, each guarded by its endpoint |
| `FRONTEND_PLAN.md` | Batch 5 marked delivered |

## 3. Endpoints used
All are `POST` with JSON unless marked *multipart*. The base is `/api/v1/`.

### Student attendance
| Endpoint | Request | Reply used |
|---|---|---|
| `student_attendance/mark_attendance/` *multipart* | `school`, `group_photo` | `{message, date, present_students: [{id, name, roll_number, in_time, out_time}]}` |
| `student_attendance/student_filter/` | `{filters: {school, date, standard, division}}` or `{filters: {student, date__gte, date__lte}}` | records `{id, student, in_time, out_time, date, roll_number…}` |
| `student_attendance/student_att_by_std_div/` | `standard, division, month` or `start_date, end_date` | rows `{student_id, student_name, attendance_details: {day: code}, present_days, absent_days, paid_holidays, weekly_offs}` |
| `student_attendance/attendance/summary/` | `school, standard, division, date` | `{total_students, present_count, absent_count, students: [{name, roll_number, status}]}` |
| `student_attendance/retrieve_attendance/` | `student_id, month` | list of `{date, in_time, out_time}` (fails today, A3) |
| `student_prof/get_student_by_std_div/` | `school, standard, division` | students of the class |

### Teacher attendance
| Endpoint | Request | Reply used |
|---|---|---|
| `teach_atte/tech_att_create/` *multipart* | `school, date, photo, user?, location?` | record |
| `teach_atte/tech_att_update/` *multipart* | `school, date, out_photo, out_time ("hh:mm:ss AM"), user?` | record |
| `teach_atte/tech_att_retrive_by_date/` | `user, date` | record or none |
| `teach_atte/tech_att_retrive_by_month/` | `user, month` | records |
| `teach_atte/tech_att_filter/` | `{filters: {school, date}}` | records |
| `teach_atte/tech_att_retrive_all/` | `school_id, month` or `start_date, end_date` | rows with `teacher_id, teacher_name`, codes incl. SL/CL/PL |
| `teacher_profile/retrieveAll_teacher_name/` | `school` | `[{id, name}]` |

### Leave and holidays
| Endpoint | Request | Reply used |
|---|---|---|
| `leave_app/create/` | `school, user, leave_type (Casual/Sick/Paid), start_date, end_date, reason` | application |
| `leave_app/retrieve/` | `user_id` | teacher's applications |
| `leave_app/teacher_leave_filter/` | `{filters: {school, status?, user?, end_date__gte?, start_date__lte?}}` | applications |
| `leave_app/leave_approval/` | `leave_id, action ('approve'/'reject')` | message |
| `leave_app/student_lev_create/` | `school_id, student, leave_type (Casual/Sick), start_date, end_date, reason` | application |
| `leave_app/leave_retrieve_student/` | `student` | `{leave_requests: [...]}` |
| `leave_app/student_leave_filter/` | `{filters: {student__school, status?, end_date__gte?, start_date__lte?}}` | applications |
| `leave_app/leave_approve/` | `id, teacher (class teacher id), status ('Approved'/'Rejected')` | message |
| `teacher_profile/teacher_retrieve/` | `id` | `no_casual_leave, no_sick_leave, no_paid_leave` |
| `student_prof/student_filter/` | `{filters: {school}}` | student names and classrooms |
| `school_leave_cal/retrieve_all/` | `school_id` | `[{id, month, from_date, to_date, festival, paid_holiday}]` |
| `school_leave_cal/create/`, `update/` | `school_id, month, from_date, to_date, festival, paid_holiday` (+ `id`) | holiday |
| `school_leave_cal/soft_delete/` | `id` | message |
| `school_class/event_retrieveAll/` | `school_id` | events for the calendar |

### Fees
| Endpoint | Request | Reply used |
|---|---|---|
| `feeStucture/fee-structure-retrieve-all/` | `school` | structures (404 = none) |
| `feeStucture/fee-structure-retrieve-id/` | `school, id` | structure (used by students) |
| `feeStucture/fee-structure-create/` | `school, year (AcademicYear id), standard, Tution, Exam_fee, Donation, books, notebook, uniform, shoes, bus, remark` | structure with `Total_amount` |
| `feeStucture/update-fee-structure/` | same + `id` | structure |
| `feeStucture/fee-history/` | `school, standard, division, Year` | `[{student, fee_records: [{…, paying_amount, pending_fee, status, installments}]}]` |
| `feeStucture/fee-record/create/` | `school, student, fee_structure, Year, paying_amount: 0, remark?` | record |
| `feeStucture/fee-record/retrieve_student/` | `school, student_id` | student's records (404 = none) |
| `feeStucture/installment/create/` | `school, fee_record, amount_paid, paid_on, paid_via, transaction_id?, remark?` | installment |
| `feeStucture/installment/update/` | `transaction_id, amount_paid, paid_on, paid_via, remark` | installment |
| `marksheet/year_retrieveAll/`, `year_current/` | as in batch 2 | academic year ids |

## 4. Role-wise access
Menus, routes and buttons follow `accessPolicy.ts`. Each sub-page is guarded by its endpoint, and the school comes from the login (super admin: the school picker).

| Feature | Super admin / Admin | Teacher | Staff | Student | Driver |
|---|---|---|---|---|---|
| Student attendance: daily, report, history | ✓ | ✓ | view | own (My attendance) | – |
| Mark with class photo | ✓ | ✓ | – | – | – |
| Teacher check in / out | for a teacher | own | – | – | – |
| Teacher daily / monthly report | ✓ | – | view | – | – |
| Teacher history | any teacher | own | any teacher | – | – |
| Teacher leave: apply | – | ✓ | – | – | – |
| Teacher leave: approve / reject | ✓ | – | view | – | – |
| Student leave: apply | – | – | – | ✓ | – |
| Student leave: approve / reject | for the class teacher | own classes | view | – | – |
| Holiday calendar | ✓ edit | view | view | view | – |
| Fee structures | ✓ edit | view | view | – | – |
| Student fees, receipts | ✓ assign / pay / edit | view | view | own (My fees) | – |
| Collection report | ✓ | ✓ | ✓ | – | – |

The collection report is guarded by `fee-record/retrieve-all/` (staff roles). `fee-history` is also open to students in the backend, so it isn't used as the guard (§8, F6).

## 5. Install and run
```bash
npm install            # no new packages in this batch
npm run dev
npm run typecheck && npm run lint && npm test && npm run build
```
The camera needs **https** (or localhost). On plain http the camera button explains this and the file chooser still works.

## 6. Checks run here
| Check | Result |
|---|---|
| TypeScript strict type check (with my type stubs) | **0 errors.** The only messages are 65 "implicit any" notes on event handlers, caused by the stubs; the real React types remove them. |
| esbuild bundle of `src/main.tsx` | **OK** |
| Logic tests in Node (21 files, one at a time) | **105 / 105 pass.** 25 are new: attendance codes and %, report totals, CSV, camera / location messages, leave days, calendar weeks and ranges, fee sums, payment limits, receipt escaping, menu rules and the holiday alias. |
| Tailwind 4 compile | **OK** (all new classes generated) |
| Chromium preview, 15 screens with sample API replies (desktop and 390 px) | **No runtime errors.** Reviewed: daily attendance, monthly report, teacher check-in, daily and report, leave lists, holiday calendar, class fees, payment form (overpayment refused), fee report, My fees. |

**Not run here:** `npm run lint` (the ESLint plugins can't be installed in my sandbox), the two Testing-Library component tests, `vite build`, and anything against a live backend.

**Please run** `npm run typecheck && npm run lint && npm test && npm run build` and send me the output.

## 7. Manual testing checklist
- [ ] **Holidays (admin).** Add "Diwali" for three days as a paid holiday. It shows in the month view and in Coming up. Edit it, then delete a test holiday.
- [ ] **Student attendance.**
  - [ ] As a teacher, open Daily for today and choose **Mark with class photo** → Open camera. Deny permission once: a message appears and "Choose a photo" still works. Upload a class photo; recognised students are listed and the table refreshes.
  - [ ] A second photo after a minute fills the out-times.
- [ ] **Reports.** Monthly report for the class: codes, %, CSV opens in Excel. Click a student to open their history.
- [ ] **Student login.** My attendance (see A3), My leave (apply), Holiday calendar, My fees with receipts.
- [ ] **Teacher login.**
  - [ ] Check in with a selfie and location. Deny location once: check-in still works with a warning. Check out later.
  - [ ] A wrong face is refused with the server's message.
- [ ] **Teacher leave.** Apply for 2 casual days: the balance drops by 2. As admin, reject it: the balance returns. Apply again, then approve.
- [ ] **Student leave.**
  - [ ] As the class teacher, approve one. Another teacher sees no buttons for that class.
  - [ ] As admin, approve for a class with a class teacher; a class without one shows "No class teacher".
- [ ] **Fees.**
  - [ ] Create a structure for standard 5 (current year). Assign it to a student.
  - [ ] Record ₹5,000 offline with a receipt number. Pending drops and the receipt prints.
  - [ ] Try more than the pending amount: it is refused. Edit the payment.
  - [ ] The collection report totals match the class pages.
- [ ] **Role & tab access.** A role whose saved list allowed "Leave" also sees Holiday calendar.
- [ ] **Mobile (390 px).** Calendar, leave lists and fee tables are readable; dialogs fit; the camera opens on the phone.

## 8. Missing APIs and backend issues (not changed; for your decision)

### Attendance
- **A1. No manual student attendance or correction.** There is no status field and no create/update endpoint for a single record. "Mark all present", Late/Half-day statuses and corrections are **not built**, because the backend can't store them.
- **A2. No staff (non-teacher) attendance.** `teach_atte` is for teacher profiles; STAFF is not in its write roles.
- **A3. `retrieve_attendance` returns 500.** It parses the stored times with a `%f` (microseconds) format that the stored strings don't have, and it breaks on an empty out-time. My attendance shows a warning and the day check instead.
- **A4. `student_att_by_std_div` ignores school and year.** It matches standard + division only. The frontend keeps only students of the selected classroom, but a super admin call can still read other schools.
- **A5. Paid holidays are never marked in `student_att_retrive_all` and `tech_att_retrive_all`,** because `holiday_dates` are built as tuples. The class report (`by_std_div`) is correct. The teacher report notes this.
- **A6. Inconsistent "present".** The day summary counts any record as present; the reports need in and out. The screens use the report rule.
- **A7. Teacher leave codes show for any application,** including pending and rejected ones.
- **A8. Check-out time comes from the client** (`out_time`); check-in uses the server clock. Location is free text and not checked.
- **A9. Photos are saved as file names, not URLs,** so selfies can't be shown back.
- **A10. No attendance export endpoint.** The CSV is built from the complete report returned by the server.

### Leave
- **L1. No cancellation, no attachments, no staff leave** endpoints. Not built.
- **L2. `leave_app/update/` lets a teacher change `status`** (TEACHER_WRITE), so a teacher could approve their own leave through the API. The frontend doesn't expose it; the backend should block it.
- **L3. `student_lev_create` doesn't save the school.** Lists filter by `student__school` instead.
- **L4. `leave_retrieve_teacher` filters `status='pending'` (lowercase)** but the data uses "Pending", so it never returns anything. Not used.
- **L5. Student leave status choices list only "Approved"** in the model, while the views use Pending / Approved / Rejected.

### Fees
- **F1. `fee-records-pdf` returns 500:** the template `fee.html` doesn't exist. Receipts and statements are printed from the stored records in the browser instead.
- **F2. `Total_amount` is computed only on create** (bus excluded) and is read-only, so editing a structure leaves the old total. Pending fees use the stored total. The UI warns; create a new structure if the total must change.
- **F3. No overpayment check in the backend.** The form blocks it.
- **F4. Installments are found by `transaction_id`, which isn't unique** (`.get()` fails on duplicates). Payments without a transaction id can't be edited. The form refuses ids already used in the class.
- **F5. `installment/all/` queries `schoolDetails.code`,** which doesn't exist, so it is broken. Not used.
- **F6. `fee-history` is open to STUDENT** and returns a whole class. The student screens never call it (My fees uses `fee-record/retrieve_student/`), but the backend should restrict it.
- **F7. `fee-structure-retrieve/` (by standard) uses `.get()`** and fails when a standard has structures for several years. The frontend uses `retrieve-id` instead.
- **F8. `fee-record/retrieve-all/` returns the student as a string** (no id), so it can't drive a list. Not used for data.
- **F9. No due dates, concessions, discounts or overdue status** in the models. Not built.
- **F10. `fee-record/update/` overwrites amounts directly,** without the installment recalculation. Not exposed, to keep balances consistent.

### Holidays
- **H1.** There is no description or academic-year field; `month` is a free string (filled with the start month's name).

## 9. Known limitations
- The collection report makes one request per class (three at a time). Large schools will take a few seconds.
- Student and teacher lists for leave and the daily views are loaded in full, without page parameters, so counts are exact. Very large schools may want server pagination later.
- Selfie and class photos are limited to 8 MB in the browser. Face matching is entirely server-side.
- Receipts are browser printouts (save as PDF from the print dialog), not server documents.
- The ESLint run and the component tests still need to be run on your machine.

## 10. Pending (later batches or backend decisions)
- **Batch 6:** transport, library, inventory and mess, front office, communication, college. **Not started; waiting for your approval.**
- **Batch 7:** admin privacy queue, audit log, final dashboard, full regression, deployment.
- **Backend decisions:** items A1–A10, L1–L5, F1–F10 above. If you add a fee PDF template, manual attendance, or leave cancellation, the frontend can wire them in.
