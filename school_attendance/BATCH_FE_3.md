# Frontend batch 3: students, admissions, teachers, staff, classrooms, events

Batch 3 of the 7-batch plan. Batches 1 and 2 are unchanged except for the small shared changes listed under "Modified files". The Django backend was not touched. Every screen calls the real endpoints, checked against the views, serializers and `accounts/access_policy.py`.

Your batch 3 message was cut off after "Total student information" in the Classrooms section. Classrooms show capacity (`total_students`) next to the real count of active students in the class. Events were built as listed in the plan.

## 1. Completed screens

### Students (`/students`)
| Screen | Route | What it does |
|---|---|---|
| Student list | `/students` | Server filter and pagination. Search by first name, last name, roll number, register number or parent mobile. Filters: academic year → standard → division (dependent), gender, active or inactive. A "No login" badge shows students without an account. |
| Roll numbers | dialog on the list | `generate-roll-number`: year → standard → division, ordered by surname, first name or mother's name. |
| Add / edit student | `/students/new`, `/students/:id/edit` | Five steps: personal, parents and guardian, address, academic, documents and login. Photo and birth / medical certificate upload. Year → standard → division dropdowns. On create, extra fields (register no., APAAR, PEN…) are saved in a second update call, because the create view ignores them. |
| Student page | `/students/:id` | Tabs: **Profile** (all sections, document links), **Class history** (enrollment history), **Certificates** (bonafide with a reason → PDF; TC → PDF), **QR & barcode** (generate / regenerate the QR; barcode PNG of the roll number). The header shows the login status. |
| Promotion | `/students/promotion` | From class (this year) → to class (another year). Each student is Promote, Detain or Left school. Optional class for detained students; roll-number order; remarks. Confirmation shows the counts. |
| Food log | `/students/food-log` | List by date. Create or edit: pick a date, then tick students class by class, with "select all" per class. Parents are notified by the backend. |
| Certificates | `/students/certificates` | Bonafide register with a date range and links to the students. Former-student bonafide register, and "New certificate" for former students (admin), which saves the entry and downloads the PDF. |

### Admissions (`/admissions`)
| Screen | Route | What it does |
|---|---|---|
| Overview | `/admissions` | Counts of enquiries, pending, approved / rejected and admission forms; latest enquiries; payment counts by status. Public page links with copy buttons. |
| Enquiries | `/admissions/enquiries` | `brochure_filter` with server pagination. Status filter (shared via `?status=`), fee paid or unpaid, search by name, application ID, contact or class. Approve or reject one, or several at once by ticking pending rows. Rejecting needs a reason. |
| Enquiry page | `/admissions/enquiries/:id` | All details, document links, rejection reason, approve / reject / edit / delete (soft). Payment card: shows the payment; an admin marks it **Completed** (the enquiry becomes paid) or **Failed**; staff can record an office payment as Pending. |
| New / edit enquiry | `/admissions/enquiries/new`, `/:id/edit` | Stepped form for office walk-ins and corrections. Uses the school masters for religion, caste and category. |
| Admission forms | `/admissions/applications` | Full list of the school; search plus year, class and admission type filters (in the browser). |
| Admission form page | `/admissions/applications/:id` | Read-only view grouped like the form, with document links; edit; delete (permanent, with confirmation). |
| New / edit admission form | `/admissions/applications/new`, `/:id/edit` | Five steps: student, parents, address, admission and previous school, documents (12 uploads). RTE and disability fields appear only when they apply. |
| Brochure fees | `/admissions/fees` | One fee per standard: list, create, edit. |
| Payments | `/admissions/payments` | Status and method filters, search, the completed total; bulk "mark completed" or "mark failed" (admin). |
| **Public** enquiry | `/enquiry/:schoolId` | No login. Shows the school name and logo, then the 4-step enquiry form. Afterwards: the application ID, then **Pay the brochure fee**: the fee for the class, the school UPI QR with that amount, and a form for the UPI transaction ID, saved as Pending. |
| **Public** admission form | `/apply/:schoolId` | No login. Full admission form, then shows the form number. |
| **Public** status | `/enquiry-status` | By application ID; by contact number (lists the IDs, one click each); or by e-mail (send code → verify). Shows only the status, name, class, fee status and rejection reason, plus the payment panel if the fee is unpaid. |

### Teachers (`/teachers`)
| Screen | Route | What it does |
|---|---|---|
| Teacher list | `/teachers` | `Teacher/filter` with server pagination. Search by name, mobile or specialization. Filters: designation, employment type, active. Shows Principal and "No login" badges. |
| Add / edit teacher | `/teachers/new`, `/teachers/:id/edit` | Four steps: personal, contact, professional (role, designation, employment, qualification, experience, leave days), photo / PAN and login. "Only one Principal" errors from the backend appear under the field. |
| Teacher page | `/teachers/:id` | Tabs: **Profile**, **Documents** (view and upload Aadhaar, degree, character certificate, bank statements PDF, payment slips PDF), **Salary & payments**, **Leave** (current balance plus yearly history), **Account** (username and login, link to password reset). Delete with confirmation (permanent). |
| Salary & payments tab | | Salary details per year: create, edit, delete. Monthly report: "Calculate & save" and "Salary slip PDF" for a chosen month. |
| Year rollover | `/teachers/rollover` | From year → to year with the four options (class teachers, subject assignments, leave reset, salary copy). Shows the result counts and warnings. |
| Salary deductions | `/teachers/deductions` | The school's PF / ESIC / MLWF / professional tax percentages: create, open by ID, edit. |

### Staff (`/staff`)
| Screen | Route | What it does |
|---|---|---|
| Staff list | `/staff` | Search; role, employment type and status filters; "No login" badge. |
| Add / edit staff | `/staff/new`, `/staff/:id/edit` | Four steps: personal, contact, job, documents (photo, PAN, Aadhaar, degree, character) and login. The active switch is shown on edit. |
| Staff page | `/staff/:id` | Profile, documents and account. |

### Classrooms and events
| Screen | Route | What it does |
|---|---|---|
| Classrooms | `/classrooms` | `classroom_filter` with server pagination. Academic year (defaults to the current one) → standard → division. Create or edit in a dialog: year, standard, division, capacity, class teacher (searchable). |
| Classroom page | `/classrooms/:id` | Active students enrolled vs capacity (warns when over), class teacher, and the students in roll-number order. |
| Events | `/events` | Cards with the cover photo, date and description; search; upcoming or past. Gallery viewer. Create and edit with several photos, previews, and removing existing photos (undo possible). Delete (soft). Students can see events. |

## 2. New and modified files

**New (58):**
```
src/api/students.ts  classrooms.ts  admissions.ts  teachers.ts  staff.ts
src/components/form/SteppedForm.tsx
src/hooks/useSchoolData.ts
src/layout/PublicLayout.tsx
src/utils/media.ts  media.test.ts
src/pages/students/   StudentsPage, StudentFormPage, StudentDetailPage, PromotionPage, FoodLogPage,
                      CertificatesPage, StudentTabs, studentFields.ts, studentFields.test.ts
src/pages/admissions/ AdmissionsOverviewPage, EnquiriesPage, EnquiryDetailPage, EnquiryFormPage,
                      ApplicationsPage, ApplicationDetailPage, ApplicationFormPage, BrochureFeesPage,
                      PaymentsPage, DecisionDialog, AdmissionTabs, labels.ts, admissionFields.ts,
                      admissionFields.test.ts
src/pages/public/     PublicEnquiryPage, PublicAdmissionPage, EnquiryStatusPage, BrochurePaymentPanel,
                      usePublicSchool.ts
src/pages/teachers/   TeachersPage, TeacherFormPage, TeacherDetailPage, TeacherSalaryTab,
                      TeacherRolloverPage, DeductionsPage, TeacherTabs, teacherFields.ts,
                      teacherFields.test.ts, recordIds.ts, recordIds.test.ts
src/pages/staff/      StaffPage, StaffFormPage, StaffDetailPage, staffFields.ts
src/pages/classrooms/ ClassroomsPage, ClassroomDetailPage
src/pages/events/     EventsPage
BATCH_FE_3.md, FRONTEND_PLAN.md (the approved 7-batch plan, now in the repo; batch 3 marked delivered)
```

**Modified (8):**
| File | Change |
|---|---|
| `src/router.tsx` | Batch 3 screens, sub-routes and public routes. Each sub-route also checks the endpoint it needs (`RequireEndpoint`). |
| `src/config/navigation.ts` | Batch numbers follow the 7-batch plan; `CURRENT_BATCH = 3`. Classrooms and Events are now separate items (Events also for students). |
| `src/config/navigation.test.ts` | Batch 3 tests added. |
| `src/auth/guards.tsx` | `RequireEndpoint` added. |
| `src/components/form/EntityForm.tsx` | `file` and `month` field types; `accept` and `hidden` options. |
| `src/api/pdf.ts` | `fetchImageUrl()` for PNG endpoints (barcode, UPI QR) with the same token refresh. |
| `src/styles/index.css` | Added primary-300 / 400 / 900. `bg-primary-300` on disabled buttons from batch 1 had no colour defined. |
| `README.md` | Public pages section and folder list. |

## 3. API integration summary

| Area | Endpoints used | Notes |
|---|---|---|
| Students | `student_prof/student_filter/` (page), `student_retrieve/`, `student_profile_create/` (multipart), `student_update/` (multipart), `get_student_by_std_div/`, `generate-roll-number/`, `generate_student_qr/`, `generate_student_br/` (PNG), `promote/`, `enrollment_history/`, `generate-bonafide/` (PDF), `generate-TC/` (PDF), `create-bonafide/` (PDF), `bonafide_filter/`, `former_bonafide_filter/`, `foodlog/login|create|update/` | |
| Classrooms | `school_class/retrieve_all_classroom/`, `classroom_filter/` (page), `retrieve_classroom/`, `create_classroom/`, `update_classroom/` | |
| Events | `school_class/event_retrieveAll/`, `event_create/` (multipart, `images` many), `event_update/` (always sends `delete_images`), `event_softdelete/` | |
| Admission forms | `student_addmission/admission_create/` (public, multipart), `admission_retrieve_All/`, `admission_retrieve/`, `admission_update/`, `admission_delete/` | |
| Enquiries | `school_brochure/create_brochure/` (public), `brochure_filter/` (page), `retrieve_brochure_all/`, `retrieve_single/`, `update_brochure/`, `delete_brochure/`, `add_brochure_adm_approve/`, `add_brochure_adm_approve_list/` | |
| Public tracking | `add_brochure_status/`, `retrieve_brochure_id/`, `send-otp/`, `verify-otp/`, `school/school_filter/` (school name) | Sent without a token. |
| Brochure fees | `broucherFee_retrieveAll/`, `broucherFee_create/`, `broucherFee_update` (no slash), `broucherFee_retrieve_std/` (public) | |
| Payments | `payment_create/` (public, always Pending), `payment_update` (no slash; admin sets Completed / Failed with `broucher`, so the enquiry is marked paid), `payment_update_list/` (bulk), `payment_retrieveAll/`, `payment_retrieve_BID/`, `school_qr/` (PNG) | No payment gateway exists, so none was added. |
| Teachers | `teacher_profile/Teacher/filter/` (page), `teacher_retrieve/`, `teacher_create/`, `teacher_update/` (multipart), `teacher_delete/`, `retrieveAll_teacher_name/`, `teacher_document_retrieve/`, `teacher_document_upload/`, `teacher_payment/create|retrieve|update|delete/`, `teacher_payment_report/create/`, `teacher_report/create/` (PDF), `leave_history/`, `year_rollover/` | |
| Deductions | `school_brochure/pf_deduction/create|retrieve|update/` | |
| Staff | `staff/staff/list/`, `get/`, `create/`, `update/` (multipart) | |

Field errors from all of these appear under the matching input. Forms with steps jump to the step that has the error.

## 4. Role-wise access

The menu and buttons come from the generated role table (`accessPolicy.ts`). A typed URL that the role may not use shows the 403 page.

| Module / action | SUPERADMIN | ADMIN | TEACHER | STAFF | STUDENT | DRIVER |
|---|---|---|---|---|---|---|
| Students: list, view, QR / barcode, certificates register, bonafide and TC PDF | ✓ (pick school) | ✓ | ✓ | ✓ | – | – |
| Students: add, edit, former-student bonafide | ✓ | ✓ | – | – | – | – |
| Promotion | ✓ | ✓ | own class only (checked by backend) | – | – | – |
| Food log: view, create, edit | ✓ | ✓ | ✓ | ✓ | – | – |
| Enquiries and admission forms: view | ✓ | ✓ | ✓ | ✓ | – | – |
| Approve / reject, edit / delete enquiry, edit / delete form, mark payment completed / failed, brochure fee create / edit | ✓ | ✓ | – | – | – | – |
| Public enquiry / admission / status pages | anyone, no login | | | | | |
| Teachers: list, view, documents | ✓ | ✓ | ✓ | ✓ | – | – |
| Teachers: add, edit, delete, upload documents, salary, reports, rollover, deductions | ✓ | ✓ | – | – | – | – |
| Staff: list, view | ✓ | ✓ | ✓ | ✓ | – | – |
| Staff: add, edit | ✓ | ✓ | – | – | – | – |
| Classrooms: list, view | ✓ | ✓ | ✓ | ✓ | – | – |
| Classrooms: create, edit | ✓ | ✓ | – | – | – | – |
| Events: view | ✓ | ✓ | ✓ | ✓ | ✓ | – |
| Events: create, edit, delete | ✓ | ✓ | – | – | – | – |

**School isolation.**
- Every screen runs on the selected school: the super admin's switcher, or the user's own school.
- Detail pages refuse records of another school: student, teacher, staff, enquiry, admission form, classroom.
- Lists without a school filter are filtered by school on the client: staff.
- The backend's school-scoped managers stay the real protection.

## 5. Install and run
```bash
cd school_frontend
npm install
cp .env.example .env.local      # VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
npm run dev
npm run typecheck && npm run lint && npm test && npm run build
```
No new npm packages in this batch.

## 6. Checks run here

These run in the sandbox, where npm can't install packages.

| Check | Result |
|---|---|
| TypeScript strict type check (hand-written type stubs for react / router / lucide) | **0 errors.** The only messages are 46 "implicit any" warnings on event handlers, caused by the stubs; the real React types remove them. |
| esbuild bundle of `src/main.tsx` | **OK**: every import resolves. |
| Logic tests: 12 files, run one file at a time with a vitest shim in Node | **63 / 63 pass** (19 new: navigation batch 3, admission / brochure fields, student fields, teacher / staff fields, remembered ids, media URLs). |
| Tailwind 4 compile of all classes | **OK**: new arbitrary classes generated. This found the missing `primary-300`, now fixed. |
| Chromium render of 17 screens with sample API replies, at 1366 / 1280 / 390 px | **No runtime errors.** Layouts were checked on the screenshots. |

**Could not run here:**
- `npm run lint`: the ESLint plugins can't be installed. I checked by hand that no hook is called after an early return.
- The Testing-Library component tests from batch 1.
- `vite build`.
- Tests against a live Django server.

Please run `npm run typecheck && npm run lint && npm test && npm run build` and send the output. The batch 1–2 results are also still outstanding.

## 7. Manual testing checklist
- [ ] **Admin.**
  - [ ] Add a student with photo and login. The student page opens. Edit and change the division, and the class link updates.
  - [ ] Generate roll numbers for the class, then the QR, and see the barcode.
  - [ ] Bonafide with a reason downloads a PDF and appears in Certificates. Fill "Left school on", then the TC downloads.
  - [ ] Former-student bonafide downloads and is listed.
- [ ] **Promotion.** Create next year's classroom first. Promote 5 A: mark one Detain and one Left. Class history shows Promoted / Detained / Left. The Left student is inactive and can't log in.
- [ ] **Food log.** Tick students from two classes and save. Edit it and remove one.
- [ ] **Public enquiry.** Open `/enquiry/<schoolId>` signed out and submit.
  - [ ] The application ID shows, and the brochure fee and UPI QR show if a fee exists for the class.
  - [ ] Submit a transaction ID. In the admin's Payments it is Pending.
  - [ ] Mark it Completed: the enquiry shows "Fee paid".
- [ ] **Status page.** By ID, by contact number, and by e-mail code. A rejected enquiry shows the reason.
- [ ] **Enquiries.** Approve two in bulk. Reject one without a reason: blocked. With a reason: saved.
- [ ] **Admission forms.** Public `/apply/<schoolId>`, then in the admin list; edit; delete.
- [ ] **Teacher.**
  - [ ] Add with login. A second Principal shows the error.
  - [ ] Upload documents (a non-PDF bank statement is refused).
  - [ ] Salary details for this year; "Salary slip PDF" for a month. This needs deduction settings and attendance.
- [ ] **Rollover.** Two years, all options; the result counts show.
- [ ] **Staff.** Add, edit, deactivate.
- [ ] **Classrooms.** Create 6 B with a class teacher; a duplicate is refused. The classroom page lists its students.
- [ ] **Events.** Create one with 3 photos, remove one in edit, delete the event.
- [ ] **Teacher login.**
  - [ ] Students, enquiries, teachers and staff are read-only, and add / edit buttons are hidden.
  - [ ] `/students/new` typed in the address bar shows 403.
  - [ ] Promotion works only for the teacher's own class.
- [ ] **Student login.** Only Events appears from batch 3.
- [ ] **Super admin.** Switch school; every list changes. Opening another school's teacher by URL shows "belongs to another school".
- [ ] **Mobile (390 px).** Tables become cards; step tabs scroll; dialogs fit.

## 8. Pending items, missing APIs and backend issues (not changed; for your decision)

**Missing APIs (worked around or left out):**
1. **No list endpoint for teacher salary records** (`teacher_payment`). Records are opened by ID. IDs created or opened are remembered in the browser per teacher and year.
2. **No list or "by school" endpoint for deduction settings** (`pf_deduction`). Same approach. The salary PDF needs exactly one record per school, so the screen warns before a second is created.
3. **No list of saved monthly salary reports.** The report is recalculated on demand.
4. **No delete endpoints:**
   - students (deactivate via edit instead)
   - staff
   - classrooms
   - brochure fees
   - food logs
   - payments
5. **No conversion "approved enquiry → admission form / student".** Staff re-enter the data.
6. **Admission forms have no status.** Approval exists only for enquiries (brochures).
7. **No public "school info" endpoint.** The public pages use the public school list to show the name and logo.

**Backend issues found (no backend change made):**
1. **`teacher_payment_report/create/` crashes (500).**
   - Cause: `pf_deductionDetails.objects.get(teacher.school_id)` passes the id positionally. It should be `get(school_id=teacher.school_id)`.
   - "Calculate & save" will fail until this is fixed. The salary slip PDF uses a different, correct view and works.
2. **`broucherFee_retrieve_std/` looks up by standard only.** If two schools have a fee for the same standard it returns 500 (MultipleObjectsReturned) or another school's fee. The public page only shows a fee whose `school` matches.
3. **`add_brochure_adm_pending/` returns every school's pending rows.** I don't use it; the enquiries list filters by school instead.
4. **`add_brochure_status/` is public and returns the whole enquiry record** (contact, address, e-mail). The UI shows only status fields, but the data is still in the reply. Consider a smaller serializer.
5. **The public `school_filter` returns full school rows** (from batch 2, noted again).
6. **`payment_create/` with status Completed does not mark the enquiry paid.** Only `payment_update` does. The UI always creates Pending and then updates.
7. **`event_update/` crashes unless `delete_images` is a string.** The UI always sends it.
8. **`student_profile_create/` ignores register no., APAAR, PEN and similar.** The UI saves them with a follow-up update.
9. **Teacher, staff and student logins are required on create** (serializer), so the forms require username and password.

**Waiting for approval:** batch 4 (subjects, homework, timetable, exams and marksheets, daily teacher log).
