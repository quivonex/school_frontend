# Final API coverage report

Backend: `quivonex/school_claude`, commit **0dbbd5e** (latest on GitHub, 30 Nov 2026). Frontend: this project at the end of batch 7.

**How this was produced.** A script read every active `path()` in the 25 app `urls.py` files mounted by `school_attendance/urls.py` (commented-out routes are ignored), the HTTP methods of each view and the role groups in `accounts/access_policy.py`. For the frontend it traced each URL to the API function that calls it, and then to the screens that call that function. An API that only has a service function, with no screen calling it, is **not** counted as integrated.

**Aliases are not double-counted.** Every URL also answers under `/api/v1/`. The frontend uses the `/api/v1/` base, and each logical API is counted once.

**Testing status.** No endpoint has been tested against a running backend: there was no backend, test data or account in my sandbox. "Implemented and Tested" is therefore **0**. What was run: strict type check, bundle, 130+ logic tests, and screen previews with sample replies (see `FINAL_TEST_REPORT.md`).

**The trust list endpoint.** `school/trust_list/` (the trust list fix) is **not in this backend commit**, so it is not in the count below. The frontend keeps calling it; it works only with the local backend that has it. If it is pushed to GitHub, the total becomes 414 and the integrated count 302.

## Summary

| Measure | Count |
|---|---|
| Total unique backend APIs (incl. health, schema, docs, admin) | **413** |
| Backend-only APIs (mobile apps, old per-role logins, health checks, docs) | 19 |
| Frontend-applicable APIs | **394** |
| Integrated (connected to a screen or the API client) | **299** |
| Successfully tested against a live backend | **0** |
| Pending: service function exists, no screen yet (Partially Implemented) | 14 |
| Blocked: backend incomplete or broken | 7 |
| Not implemented on purpose (unsafe or replaced) | 8 |
| Not implemented, not needed (another list / filter already returns the data) | 66 |
| **API integration coverage**, integrated ÷ frontend-applicable | **75.9%** (299/394) |
| Integration coverage of the APIs the screens need, integrated ÷ (applicable − not needed) | 91.2% (299/328) |
| **Integration testing coverage** (live backend) | **0%**: blocked, no backend or test accounts available here |

By module:

| Module | APIs | Integrated | Partial | Not needed / not exposed | Backend incomplete | Backend-only |
|---|---|---|---|---|---|---|
| Admissions | 5 | 5 | 0 | 0 | 0 | 0 |
| Admissions & brochure | 29 | 25 | 1 | 3 | 0 | 0 |
| Authentication & privacy | 16 | 16 | 0 | 0 | 0 | 0 |
| Classrooms & events | 14 | 9 | 1 | 4 | 0 | 0 |
| College | 4 | 2 | 0 | 1 | 1 | 0 |
| Communication (app versions) | 7 | 3 | 0 | 0 | 0 | 4 |
| Daily teacher log | 7 | 6 | 0 | 1 | 0 | 0 |
| Exams, marks & academic years | 27 | 20 | 0 | 6 | 1 | 0 |
| Fees | 16 | 9 | 2 | 2 | 3 | 0 |
| Front office (contact) | 4 | 3 | 0 | 1 | 0 | 0 |
| Front office (help numbers) | 4 | 4 | 0 | 0 | 0 | 0 |
| Holiday calendar | 6 | 4 | 0 | 2 | 0 | 0 |
| Inventory & mess | 17 | 13 | 0 | 4 | 0 | 0 |
| Leave | 12 | 8 | 0 | 3 | 1 | 0 |
| Library | 17 | 12 | 1 | 4 | 0 | 0 |
| Masters (geography) | 18 | 15 | 0 | 3 | 0 | 0 |
| Platform | 5 | 0 | 0 | 0 | 0 | 5 |
| Schools, setup & front office | 55 | 38 | 1 | 15 | 0 | 1 |
| Staff | 5 | 4 | 0 | 0 | 0 | 1 |
| Student attendance | 6 | 4 | 1 | 0 | 1 | 0 |
| Students | 24 | 18 | 1 | 5 | 0 | 0 |
| Subjects, homework & timetable | 25 | 17 | 3 | 5 | 0 | 0 |
| Super admin, masters & communication | 26 | 16 | 0 | 5 | 0 | 5 |
| Teacher attendance | 6 | 6 | 0 | 0 | 0 | 0 |
| Teachers | 20 | 16 | 1 | 1 | 0 | 2 |
| Transport | 38 | 26 | 2 | 9 | 0 | 1 |

## Full table

Methods come from the view classes, and roles from `access_policy.py`. "SUPERADMIN (not in policy)" means the URL is missing from the table: every other role is refused, and the super admin passes every check. Accounts endpoints use their own permission classes. Screens are the source files that call the endpoint (under `src/pages/` unless shown otherwise).

| Module | API Endpoint | Method | Allowed Role | Frontend Screen | Integration Status | Testing Status | Remarks |
|---|---|---|---|---|---|---|---|
| Admissions | `/api/v1/student_addmission/admission_create/` | POST | Public | admissions/ApplicationFormPage, public/PublicAdmissionPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions | `/api/v1/student_addmission/admission_delete/` | POST | SUPERADMIN, ADMIN | admissions/ApplicationDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions | `/api/v1/student_addmission/admission_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/ApplicationDetailPage, admissions/ApplicationFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions | `/api/v1/student_addmission/admission_retrieve_All/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/AdmissionsOverviewPage, admissions/ApplicationsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions | `/api/v1/student_addmission/admission_update/` | POST | SUPERADMIN, ADMIN | admissions/ApplicationFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/add_brochure_adm_approve/` | POST | SUPERADMIN, ADMIN | admissions/EnquiriesPage, admissions/EnquiryDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/add_brochure_adm_approve_list/` | POST | SUPERADMIN, ADMIN | admissions/EnquiriesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/add_brochure_adm_pending/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Admissions & brochure | `/api/v1/school_brochure/add_brochure_status/` | POST | Public | public/EnquiryStatusPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/brochure_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/EnquiriesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/broucherFee_create/` | POST | SUPERADMIN, ADMIN | admissions/BrochureFeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/broucherFee_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/BrochureFeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/broucherFee_retrieve_ID/` | POST | Public | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Admissions & brochure | `/api/v1/school_brochure/broucherFee_retrieve_std/` | POST | Public | public/BrochurePaymentPanel | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/broucherFee_update` | POST | SUPERADMIN, ADMIN | admissions/BrochureFeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/create_brochure/` | POST | Public | admissions/EnquiryFormPage, public/PublicEnquiryPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/delete_brochure/` | POST | SUPERADMIN, ADMIN | admissions/EnquiryDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/payment_create/` | POST | Public | admissions/EnquiryDetailPage, public/BrochurePaymentPanel | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/payment_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/AdmissionsOverviewPage, admissions/PaymentsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/payment_retrieve_BID/` | POST | Public | admissions/EnquiryDetailPage, public/BrochurePaymentPanel | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/payment_retrieve_ID/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Admissions & brochure | `/api/v1/school_brochure/payment_update` | POST | Public | admissions/EnquiryDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/payment_update_list/` | POST | SUPERADMIN, ADMIN | admissions/PaymentsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/pf_deduction/create/` | POST | SUPERADMIN, ADMIN | teachers/DeductionsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/pf_deduction/delete/` | POST | SUPERADMIN, ADMIN | - | Not Implemented | Not tested | Deductions are edited; no delete action in the salary screen. |
| Admissions & brochure | `/api/v1/school_brochure/pf_deduction/retrieve/` | POST | SUPERADMIN, ADMIN | teachers/DeductionsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/pf_deduction/update/` | POST | SUPERADMIN, ADMIN | teachers/DeductionsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/retrieve_brochure_all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/AdmissionsOverviewPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/retrieve_brochure_id/` | POST | Public | public/EnquiryStatusPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/retrieve_single/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | admissions/EnquiryDetailPage, admissions/EnquiryFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/school_qr/` | POST | Public | public/BrochurePaymentPanel | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/send-otp/` | POST | Public | public/EnquiryStatusPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/update_brochure/` | POST | SUPERADMIN, ADMIN | admissions/EnquiryFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Admissions & brochure | `/api/v1/school_brochure/verify-otp/` | POST | Public | public/EnquiryStatusPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/audit-logs/` | GET | SUPERADMIN, ADMIN | audit/AuditLogPage, dashboard/AdminDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/change-password/` | POST | Any signed-in user | account/ChangePasswordPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/consent/` | GET, POST | Any signed-in user | DashboardPage, privacy/ConsentPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/data-deletion/` | POST | Any signed-in user | privacy/DataDeletionPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/data-deletion/process/` | POST | SUPERADMIN, ADMIN | audit/DeletionRequestsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/data-deletion/requests/` | GET | SUPERADMIN, ADMIN | audit/DeletionRequestsPage, dashboard/AdminDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/login/` | POST | Public | auth/AuthProvider | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/logout-all/` | POST | Any signed-in user | auth/AuthProvider | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/logout/` | POST | Any signed-in user | auth/AuthProvider | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/me/` | GET | Any signed-in user | auth/AuthProvider | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/my-data/` | GET | Any signed-in user | privacy/DataDeletionPage, privacy/MyDataPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/password/admin-reset/` | POST | SUPERADMIN, ADMIN | users/PasswordResetPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/password/forgot/` | POST | Public | auth/ForgotPasswordPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/password/reset/` | POST | Public | auth/ResetPasswordPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/register/` | POST | SUPERADMIN, ADMIN | users/CreateLoginPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Authentication & privacy | `/api/v1/auth/token/refresh/` | POST | Public (refresh token) | api/client (all screens) | Implemented but Not Integration-Tested | Not integration-tested | Called by the API client on a 401 (one shared refresh; no loop). |
| Classrooms & events | `/api/v1/school_class/classroom_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | classrooms/ClassroomsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/create_classroom/` | POST | SUPERADMIN, ADMIN | classrooms/ClassroomsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/event_create/` | POST | SUPERADMIN, ADMIN | events/EventsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/event_filters/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Classrooms & events | `/api/v1/school_class/event_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Classrooms & events | `/api/v1/school_class/event_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | calendar/HolidayCalendarPage, dashboard/AdminDashboards, dashboard/PersonalDashboards (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/event_softdelete/` | POST | SUPERADMIN, ADMIN | events/EventsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/event_update/` | POST | SUPERADMIN, ADMIN | events/EventsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/retrieve_all_classroom/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, dashboard/PersonalDashboards, hooks/useSchoolData | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/retrieve_classroom/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | classrooms/ClassroomDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Classrooms & events | `/api/v1/school_class/retrive_div/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Classrooms & events | `/api/v1/school_class/retrive_roll_num/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Classrooms & events | `/api/v1/school_class/retrive_std/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Classrooms & events | `/api/v1/school_class/update_classroom/` | POST | SUPERADMIN, ADMIN | classrooms/ClassroomsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| College | `/api/v1/college/Department/retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| College | `/api/v1/college/Department/retriveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | college/CollegePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| College | `/api/v1/college/Department/save/` | POST | SUPERADMIN | college/CollegePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| College | `/api/v1/college/Department/update/` | POST | SUPERADMIN | - | Backend Incomplete | Not tested | View needs a pk argument that the URL does not pass (500). |
| Communication (app versions) | `/api/v1/update_app/create/` | POST | SUPERADMIN | communication/AppVersionsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Communication (app versions) | `/api/v1/update_app/create_driver_update/` | POST | SUPERADMIN | communication/AppVersionsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Communication (app versions) | `/api/v1/update_app/create_student_update/` | POST | SUPERADMIN | communication/AppVersionsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Communication (app versions) | `/api/v1/update_app/get_driver_update/` | POST | Public | - | Backend-Only API | n/a | Read by the driver mobile app at start-up. |
| Communication (app versions) | `/api/v1/update_app/get_force_update/` | POST | Public | - | Backend-Only API | n/a | Read by the teacher mobile app at start-up. |
| Communication (app versions) | `/api/v1/update_app/get_student_update/` | POST | Public | - | Backend-Only API | n/a | Read by the student mobile app at start-up. |
| Communication (app versions) | `/api/v1/update_app/save-fcm-token/` | POST | All 6 roles | - | Backend-Only API | n/a | Mobile apps register their push token; no web push. |
| Daily teacher log | `/api/v1/DT/dailyteacher/delete/` | POST | SUPERADMIN, ADMIN, TEACHER | dailylog/DailyLogPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Daily teacher log | `/api/v1/DT/dailyteacher/detail/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dailylog/DailyLogFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Daily teacher log | `/api/v1/DT/dailyteacher/filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dailylog/DailyLogPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Daily teacher log | `/api/v1/DT/dailyteacher/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Daily teacher log | `/api/v1/DT/dailyteacher/retriveByDate/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dailylog/DailyLogFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Daily teacher log | `/api/v1/DT/dailyteacher/retriveByDatePDF/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dailylog/DailyLogPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Daily teacher log | `/api/v1/DT/dailyteacher/save/` | POST | SUPERADMIN, ADMIN, TEACHER | dailylog/DailyLogFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/exam_create/` | POST | SUPERADMIN, ADMIN | exams/ExamsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/exam_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | exams/ExamDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/exam_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | exams/ExamTimetablePage, exams/ExamsPage, exams/MarksEntryPage (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/exam_retrieveAllBYyear/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Exams, marks & academic years | `/api/v1/marksheet/exam_timetable_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | exams/ExamDetailPage, exams/ExamTimetablePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/exam_update/` | POST | SUPERADMIN, ADMIN | exams/ExamsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/examsub_create/` | POST | SUPERADMIN, ADMIN | exams/PaperEditor | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/examsub_delete/` | POST | SUPERADMIN, ADMIN | exams/ExamDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/examsub_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Exams, marks & academic years | `/api/v1/marksheet/examsub_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | exams/ExamDetailPage, exams/ExamsPage, exams/MarksEntryPage (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/examsub_retrieve_by_sub/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Exams, marks & academic years | `/api/v1/marksheet/examsub_update/` | POST | SUPERADMIN, ADMIN | exams/PaperEditor | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/get_pdf_std_marksheet/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Backend Incomplete | Not tested | Test view: takes raw HTML and reads missing fields. Marksheet PDFs use get_student_marksheet/. |
| Exams, marks & academic years | `/api/v1/marksheet/get_student_marksheet/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | exams/MarksheetsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/marksheet_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | exams/MarksEntryPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/marksheet_update/` | POST | SUPERADMIN, ADMIN, TEACHER | exams/MarksEntryPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/timetable_create/` | POST | SUPERADMIN, ADMIN | exams/PaperDateEditor | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/timetable_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Exams, marks & academic years | `/api/v1/marksheet/timetable_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Exams, marks & academic years | `/api/v1/marksheet/timetable_update/` | POST | SUPERADMIN, ADMIN | exams/PaperDateEditor | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/year_create/` | POST | SUPERADMIN, ADMIN | setup/AcademicYearsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/year_current/` | POST | All 6 roles | hooks/useSchoolData, setup/AcademicYearsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/year_delete/` | POST | SUPERADMIN, ADMIN | setup/AcademicYearsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/year_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Exams, marks & academic years | `/api/v1/marksheet/year_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | hooks/useSchoolData, setup/AcademicYearsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/year_set_current/` | POST | SUPERADMIN, ADMIN | setup/AcademicYearsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Exams, marks & academic years | `/api/v1/marksheet/year_update/` | POST | SUPERADMIN, ADMIN | setup/AcademicYearsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-history/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | fees/FeeReportPage, fees/FeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-record/create/` | POST | SUPERADMIN, ADMIN | fees/FeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-record/retrieve-all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Fees | `/api/v1/feeStucture/fee-record/retrieveId/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Fees | `/api/v1/feeStucture/fee-record/retrieve_student/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | dashboard/PersonalDashboards, fees/MyFees | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-record/update/` | POST | SUPERADMIN, ADMIN | - | Not Implemented | Not tested | Not exposed on purpose: overwrites paid / pending amounts without installment recalculation. |
| Fees | `/api/v1/feeStucture/fee-records-pdf/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Backend Incomplete | Not tested | Template fee.html is missing (500). Receipts are printed in the browser. |
| Fees | `/api/v1/feeStucture/fee-structure-create/` | POST | SUPERADMIN, ADMIN | fees/FeeStructuresPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-structure-retrieve-all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | fees/FeeStructuresPage, fees/FeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-structure-retrieve-id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | fees/MyFees | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/fee-structure-retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Backend Incomplete | Not tested | Uses .get() by standard and fails when a standard has structures for several years. retrieve-id is used. |
| Fees | `/api/v1/feeStucture/installment/all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Backend Incomplete | Not tested | Queries schoolDetails.code, which does not exist (fails). |
| Fees | `/api/v1/feeStucture/installment/create/` | POST | SUPERADMIN, ADMIN | fees/FeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/installment/get/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Fees | `/api/v1/feeStucture/installment/update/` | POST | SUPERADMIN, ADMIN | fees/FeesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Fees | `/api/v1/feeStucture/update-fee-structure/` | POST | SUPERADMIN, ADMIN | fees/FeeStructuresPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (contact) | `/api/v1/school_contact_us/contact_us_create/` | POST | SUPERADMIN, ADMIN | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (contact) | `/api/v1/school_contact_us/contact_us_delete/` | POST | SUPERADMIN, ADMIN | - | Not Implemented | Not tested | The contact card is edited, not deleted. |
| Front office (contact) | `/api/v1/school_contact_us/contact_us_retrieve/` | POST | Public | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (contact) | `/api/v1/school_contact_us/contact_us_update/` | POST | SUPERADMIN, ADMIN | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (help numbers) | `/api/v1/school_help/help_num_create/` | POST | SUPERADMIN, ADMIN | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (help numbers) | `/api/v1/school_help/help_num_delete/` | POST | SUPERADMIN, ADMIN | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (help numbers) | `/api/v1/school_help/help_num_retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Front office (help numbers) | `/api/v1/school_help/help_num_update/` | POST | SUPERADMIN, ADMIN | office/ContactPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Holiday calendar | `/api/v1/school_leave_cal/create/` | POST | SUPERADMIN, ADMIN | calendar/HolidayCalendarPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Holiday calendar | `/api/v1/school_leave_cal/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Holiday calendar | `/api/v1/school_leave_cal/retrieve_all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | attendance/StudentAttendancePage, calendar/HolidayCalendarPage, dashboard/PersonalDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Holiday calendar | `/api/v1/school_leave_cal/schoolLeave_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Holiday calendar | `/api/v1/school_leave_cal/soft_delete/` | POST | SUPERADMIN, ADMIN | calendar/HolidayCalendarPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Holiday calendar | `/api/v1/school_leave_cal/update/` | POST | SUPERADMIN, ADMIN | calendar/HolidayCalendarPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/Daymenu/create/` | POST | SUPERADMIN, ADMIN, STAFF | mess/MessMenuPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/Daymenu/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Inventory & mess | `/api/v1/item/Daymenu/retrieve_All/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | mess/MessMenuPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/Daymenu/update/` | POST | SUPERADMIN, ADMIN, STAFF | mess/MessMenuPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/item_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Inventory & mess | `/api/v1/item/item_month_used_data/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | inventory/UsagePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/item_monthly_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | inventory/StockPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/item_update/` | POST | SUPERADMIN, ADMIN, STAFF | inventory/ItemsPage, inventory/StockPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/item_use/` | POST | SUPERADMIN, ADMIN, STAFF | inventory/StockPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/item_used_data/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | inventory/UsagePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/items_create/` | POST | SUPERADMIN, ADMIN, STAFF | inventory/ItemsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/items_name_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | inventory/ItemsPage, inventory/StockPage, inventory/UsagePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/items_retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Inventory & mess | `/api/v1/item/monthly_stock_pdf/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | inventory/StockPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/stock_create/` | POST | SUPERADMIN, ADMIN, STAFF | inventory/StockPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Inventory & mess | `/api/v1/item/stock_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Inventory & mess | `/api/v1/item/waste_create/` | POST | SUPERADMIN, ADMIN, STAFF | inventory/StockPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/create/` | POST | SUPERADMIN, ADMIN, TEACHER | leave/TeacherLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/leave_approval/` | POST | SUPERADMIN, ADMIN | leave/TeacherLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/leave_approve/` | POST | SUPERADMIN, ADMIN, TEACHER | leave/StudentLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/leave_list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Odd filtering logic; the filter endpoints are used instead. |
| Leave | `/api/v1/leave_app/leave_retrieve_student/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | leave/StudentLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/leave_retrieve_teacher/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Backend Incomplete | Not tested | Filters status='pending' (lowercase); data uses 'Pending', so it is always empty. student_leave_filter/ is used. |
| Leave | `/api/v1/leave_app/pending_requests/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Odd filtering logic; teacher_leave_filter/ with status=Pending is used instead. |
| Leave | `/api/v1/leave_app/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/PersonalDashboards, leave/TeacherLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/student_leave_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, leave/StudentLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/student_lev_create/` | POST | SUPERADMIN, ADMIN, STUDENT | leave/StudentLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/teacher_leave_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, leave/TeacherLeavePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Leave | `/api/v1/leave_app/update/` | POST | SUPERADMIN, ADMIN, TEACHER | - | Not Implemented | Not tested | Not exposed on purpose: lets a teacher change the status of their own leave (self-approval risk). |
| Library | `/api/v1/library/book/create/` | POST | SUPERADMIN, ADMIN, STAFF | library/BooksPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/book/delete/` | POST | SUPERADMIN, ADMIN, STAFF | library/BooksPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/book/filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Library | `/api/v1/library/book/get-by-id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Library | `/api/v1/library/book/get-by-school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | dashboard/AdminDashboards, library/BooksPage, library/IssuesPage (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/book/update/` | POST | SUPERADMIN, ADMIN, STAFF | library/BooksPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/category/create/` | POST | SUPERADMIN, ADMIN, STAFF | library/CategoriesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/category/delete/` | POST | SUPERADMIN, ADMIN, STAFF | library/CategoriesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/category/get-by-id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Library | `/api/v1/library/category/get-by-school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | library/CategoriesPage, library/useLibrary | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/category/update/` | POST | SUPERADMIN, ADMIN, STAFF | library/CategoriesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/issue/create/` | POST | SUPERADMIN, ADMIN, STAFF | library/IssuesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/issue/delete/` | POST | SUPERADMIN, ADMIN, STAFF | library/IssuesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/issue/get-by-id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Library | `/api/v1/library/issue/get-by-school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, dashboard/PersonalDashboards, library/useLibrary | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/issue/update/` | POST | SUPERADMIN, ADMIN, STAFF | library/IssuesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Library | `/api/v1/library/issue_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Masters (geography) | `/api/v1/state/distict_create/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/distict_delete/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/distict_retrieve/` | POST | Public | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Masters (geography) | `/api/v1/state/distict_retrieveAll/` | POST | Public | hooks/useGeography, masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/distict_retrieveAll_Active/` | POST | Public | hooks/useGeography | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/distict_update/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/state_create/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/state_delete/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/state_retrieve/` | POST | Public | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Masters (geography) | `/api/v1/state/state_retrieveAll/` | POST | Public | hooks/useGeography, masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/state_retrieveAll_Active/` | POST | Public | hooks/useGeography | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/state_update/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/taluka_create/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/taluka_delete/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/taluka_retrieve/` | POST | Public | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Masters (geography) | `/api/v1/state/taluka_retrieveAll/` | POST | Public | hooks/useGeography, masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/taluka_retrieveAll_Active/` | POST | Public | hooks/useGeography | Implemented but Not Integration-Tested | Not integration-tested |  |
| Masters (geography) | `/api/v1/state/taluka_update/` | POST | SUPERADMIN | masters/GeographyPages | Implemented but Not Integration-Tested | Not integration-tested |  |
| Platform | `/admin/` | GET | Django admin / docs | - | Backend-Only API | n/a | Django admin site. |
| Platform | `/api/docs/` | GET | Django admin / docs | - | Backend-Only API | n/a | Swagger UI for developers. |
| Platform | `/api/schema/` | GET | Django admin / docs | - | Backend-Only API | n/a | OpenAPI schema for developers. |
| Platform | `/health/` | GET | Public | - | Backend-Only API | n/a | Load-balancer health check. |
| Platform | `/health/ready/` | GET | Public | - | Backend-Only API | n/a | Readiness probe (database). |
| Schools, setup & front office | `/api/v1/school/adm_filter/` | POST | SUPERADMIN, ADMIN | dashboard/AdminDashboards, platform/SchoolAdminsPage, platform/SchoolDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/adm_login/` | POST | Public | - | Backend-Only API | n/a | Old per-role login; the app uses auth/login/. |
| Schools, setup & front office | `/api/v1/school/adm_profile/` | POST | SUPERADMIN (not in policy) | platform/SchoolAdminsPage | Implemented but Not Integration-Tested | Not integration-tested | Not listed in access_policy.py; works for the super admin only. |
| Schools, setup & front office | `/api/v1/school/adm_profile_retrive/` | POST | SUPERADMIN, ADMIN | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Schools, setup & front office | `/api/v1/school/adm_update/` | POST | SUPERADMIN, ADMIN | platform/SchoolAdminsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/create/break-time/` | POST | SUPERADMIN, ADMIN | setup/BreakTimesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/create/period/` | POST | SUPERADMIN, ADMIN | setup/PeriodsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/create/time-master/` | POST | SUPERADMIN, ADMIN | setup/TimeMasterPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/donation/create/` | POST | SUPERADMIN, ADMIN | office/DonationsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/donation/list/` | POST | SUPERADMIN, ADMIN | office/DonationsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/donation/retrieve/` | POST | SUPERADMIN, ADMIN | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/donation/update/` | POST | SUPERADMIN, ADMIN | office/DonationsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/leave_policy_create/` | POST | SUPERADMIN, ADMIN | setup/LeavePoliciesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/leave_policy_retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/leave_policy_retriveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | setup/LeavePoliciesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/leave_policy_retrive_role/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/leave_policy_update/` | POST | SUPERADMIN, ADMIN | setup/LeavePoliciesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/list/break-time/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | setup/BreakTimesPage, timetable/useSchoolTimes | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/list/period/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | setup/PeriodsPage, timetable/useSchoolTimes | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/list/time-master/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | setup/TimeMasterPage, timetable/useSchoolTimes | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/notice/create/` | POST | SUPERADMIN, ADMIN | communication/NoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/notice/filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/notice/get/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/notice/getByRole/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/notice/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | communication/NoticesPage, dashboard/AdminDashboards, dashboard/PersonalDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/notice/retrive_id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | communication/NoticesPage, dashboard/PersonalDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/notice/update/` | POST | SUPERADMIN, ADMIN | communication/NoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/retrieve/break-time/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/retrieve/period/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/retrieve/time-master/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/retrieve/time-master_by_day/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/role/retrieve/` | POST | All 6 roles | auth/TabAccess, setup/TabAccessPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/role/save/` | POST | SUPERADMIN, ADMIN | setup/TabAccessPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/school_create/` | POST | SUPERADMIN | platform/SchoolFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/school_filter/` | POST | Public | dashboard/AdminDashboards, hooks/useTrusts, platform/SchoolsPage (+2) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/school_retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | platform/SchoolDetailPage, platform/SchoolFormPage, school/SchoolProvider | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/school_retriveAll/` | POST | Public | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/school_update/` | POST | SUPERADMIN, ADMIN | platform/SchoolFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/tour-create/` | POST | SUPERADMIN, ADMIN, TEACHER | office/ToursPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/tour-filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/tour-list-teacher/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | office/ToursPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/tour-list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | office/ToursPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/tour-retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/tour-update/` | POST | SUPERADMIN, ADMIN, TEACHER | office/ToursPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/trust_create/` | POST | SUPERADMIN | platform/TrustsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/trust_retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | hooks/useTrusts, platform/TrustsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/trust_update/` | POST | SUPERADMIN | platform/TrustsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/update/break-time/` | POST | SUPERADMIN, ADMIN | setup/BreakTimesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/update/period/` | POST | SUPERADMIN, ADMIN | setup/PeriodsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/update/time-master/` | POST | SUPERADMIN, ADMIN | setup/TimeMasterPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/visitor/create/` | POST | SUPERADMIN, ADMIN, STAFF | office/VisitorsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/visitor/filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/visitor/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/PersonalDashboards, office/VisitorsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Schools, setup & front office | `/api/v1/school/visitor/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Schools, setup & front office | `/api/v1/school/visitor/update/` | POST | SUPERADMIN, ADMIN, STAFF | office/VisitorsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Staff | `/api/v1/staff/staff/create/` | POST | SUPERADMIN, ADMIN | staff/StaffFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Staff | `/api/v1/staff/staff/get/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | staff/StaffDetailPage, staff/StaffFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Staff | `/api/v1/staff/staff/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, staff/StaffPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Staff | `/api/v1/staff/staff/login/` | POST | Public | - | Backend-Only API | n/a | Old per-role login; the app uses auth/login/. |
| Staff | `/api/v1/staff/staff/update/` | POST | SUPERADMIN, ADMIN | staff/StaffFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Student attendance | `/api/v1/student_attendance/attendance/summary/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | attendance/MyAttendance | Implemented but Not Integration-Tested | Not integration-tested |  |
| Student attendance | `/api/v1/student_attendance/mark_attendance/` | POST | SUPERADMIN, ADMIN, TEACHER | attendance/StudentAttendancePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Student attendance | `/api/v1/student_attendance/retrieve_attendance/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | attendance/MyAttendance, dashboard/PersonalDashboards | Backend Incomplete | Not tested | Connected (My attendance) but fails on the server (strptime '%f'); the page falls back to the day check. |
| Student attendance | `/api/v1/student_attendance/student_att_by_std_div/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/StudentAttendanceHistoryPage, attendance/StudentAttendanceReportPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Student attendance | `/api/v1/student_attendance/student_att_retrive_all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Student attendance | `/api/v1/student_attendance/student_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/StudentAttendanceHistoryPage, attendance/StudentAttendancePage, dashboard/AdminDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/bonafide_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/CertificatesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/create-bonafide/` | POST | SUPERADMIN, ADMIN | students/CertificatesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/enrollment_history/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | students/StudentDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/foodlog/create/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/FoodLogPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/foodlog/login/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/FoodLogPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/foodlog/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Students | `/api/v1/student_prof/foodlog/update/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/FoodLogPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/former_bonafide_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/CertificatesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/generate-RollNo/` | POST | SUPERADMIN, ADMIN | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Students | `/api/v1/student_prof/generate-TC/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/StudentDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/generate-bonafide/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | students/StudentDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/generate-roll-number/` | POST | SUPERADMIN, ADMIN | students/StudentsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/generate_student_br/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | students/StudentDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/generate_student_qr/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | students/StudentDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/getSchoolData/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Students | `/api/v1/student_prof/get_student_by_std_div/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/StudentAttendanceHistoryPage, attendance/StudentAttendancePage, attendance/StudentAttendanceReportPage (+4) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/promote/` | POST | SUPERADMIN, ADMIN, TEACHER | students/PromotionPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/student_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | communication/NoticesPage, dashboard/AdminDashboards, leave/StudentLeavePage (+4) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/student_prof_retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Students | `/api/v1/student_prof/student_profile_create/` | POST | SUPERADMIN, ADMIN | students/StudentFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/student_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | hooks/useAcademics, students/StudentDetailPage, students/StudentFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Students | `/api/v1/student_prof/student_retrieveall/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Students | `/api/v1/student_prof/student_retrievebyGender/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Students | `/api/v1/student_prof/student_update/` | POST | SUPERADMIN, ADMIN | students/StudentFormPage, transport/StudentTransportPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_create/` | POST | SUPERADMIN, ADMIN, TEACHER | homework/HomeworkPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/PersonalDashboards, homework/HomeworkPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_retrieve_classroom_id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | dashboard/PersonalDashboards, homework/StudentHomework | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_retrieve_id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_retrieve_teacher_id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Subjects, homework & timetable | `/api/v1/school_homework/homework_update/` | POST | SUPERADMIN, ADMIN, TEACHER | homework/HomeworkPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/subject_create/` | POST | SUPERADMIN, ADMIN | subjects/SubjectsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/subject_delete/` | POST | SUPERADMIN, ADMIN | subjects/SubjectsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/subject_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | subjects/SubjectsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/subject_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Subjects, homework & timetable | `/api/v1/school_homework/subject_retrieveAll/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | dashboard/PersonalDashboards, hooks/useAcademics | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/subject_update/` | POST | SUPERADMIN, ADMIN | subjects/SubjectsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/teacher-subject/all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/PersonalDashboards, hooks/useAcademics | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/teacher-subject/create/` | POST | SUPERADMIN, ADMIN | subjects/AssignmentsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/teacher-subject/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Subjects, homework & timetable | `/api/v1/school_homework/teacher-subject/retrieve_class/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Subjects, homework & timetable | `/api/v1/school_homework/teacher-subject/update/` | POST | SUPERADMIN, ADMIN | subjects/AssignmentsPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/create/` | POST | SUPERADMIN, ADMIN | timetable/CellEditor | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | timetable/TimetablePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/list/App/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | dashboard/PersonalDashboards, timetable/TimetablePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/retrive/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/retrive_id/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/retrive_teacher/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dailylog/DailyLogFormPage, dashboard/PersonalDashboards, timetable/CellEditor (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Subjects, homework & timetable | `/api/v1/school_homework/timetable/update/` | POST | SUPERADMIN, ADMIN | timetable/CellEditor | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/Treporting-request/retrieve/` | POST | SUPERADMIN | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Super admin, masters & communication | `/api/v1/superuser/Treporting-request/update/` | POST | SUPERADMIN (not in policy) | communication/ReportingPage | Implemented but Not Integration-Tested | Not integration-tested | Not listed in access_policy.py; works for the super admin only. |
| Super admin, masters & communication | `/api/v1/superuser/Treporting-retrieveAll/` | POST | SUPERADMIN | communication/ReportingPage, dashboard/AdminDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/cast/create/` | POST | SUPERADMIN, ADMIN | masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/cast/get/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Super admin, masters & communication | `/api/v1/superuser/cast/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | hooks/useSchoolData, masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/cast/update/` | POST | SUPERADMIN, ADMIN | masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/category/create/` | POST | SUPERADMIN, ADMIN | masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/category/get/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Super admin, masters & communication | `/api/v1/superuser/category/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | hooks/useSchoolData, masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/category/update/` | POST | SUPERADMIN, ADMIN | masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/religion/create/` | POST | SUPERADMIN, ADMIN | masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/religion/get/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Super admin, masters & communication | `/api/v1/superuser/religion/list/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | hooks/useSchoolData, masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/religion/update/` | POST | SUPERADMIN, ADMIN | masters/SchoolMastersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/school_notice/create/` | POST | SUPERADMIN | communication/PlatformNoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/school_notice/delete/` | POST | SUPERADMIN | communication/PlatformNoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/school_notice/retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | communication/PlatformNoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/school_notice/retrieveAll/` | POST | Public | communication/PlatformNoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/school_notice/retrieveId/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF, STUDENT | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Super admin, masters & communication | `/api/v1/superuser/school_notice/update/` | POST | SUPERADMIN | communication/PlatformNoticesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Super admin, masters & communication | `/api/v1/superuser/send_notification/` | POST | Public | - | Backend-Only API | n/a | Needs a raw FCM device token; used by server/mobile flows, not by people. |
| Super admin, masters & communication | `/api/v1/superuser/superadmin/create/` | POST | SUPERADMIN (not in policy) | - | Backend-Only API | n/a | Super admin accounts are created on the server (createsuperuser / auth/register/). |
| Super admin, masters & communication | `/api/v1/superuser/superadmin/login/` | POST | Public | - | Backend-Only API | n/a | Old super admin login; the app uses auth/login/. |
| Super admin, masters & communication | `/api/v1/superuser/superadmin/retrieve/` | POST | Public | - | Backend-Only API | n/a | Legacy super admin profile; auth/me/ is used. |
| Super admin, masters & communication | `/api/v1/superuser/superadmin/update/` | POST | SUPERADMIN (not in policy) | - | Backend-Only API | n/a | Legacy super admin profile; not needed by the panel. |
| Teacher attendance | `/api/v1/teach_atte/tech_att_create/` | POST | SUPERADMIN, ADMIN, TEACHER | attendance/TeacherAttendancePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teacher attendance | `/api/v1/teach_atte/tech_att_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/TeacherAttendanceDailyPage, dashboard/AdminDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teacher attendance | `/api/v1/teach_atte/tech_att_retrive_all/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/TeacherAttendanceReportPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teacher attendance | `/api/v1/teach_atte/tech_att_retrive_by_date/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/TeacherAttendancePage, dashboard/PersonalDashboards | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teacher attendance | `/api/v1/teach_atte/tech_att_retrive_by_month/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | attendance/TeacherAttendanceHistoryPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teacher attendance | `/api/v1/teach_atte/tech_att_update/` | POST | SUPERADMIN, ADMIN, TEACHER | attendance/TeacherAttendancePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/School_retrieveAll_teacher_name/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Teachers | `/api/v1/teacher_profile/Student_login/` | POST | Public | - | Backend-Only API | n/a | Old per-role login; the app uses auth/login/. |
| Teachers | `/api/v1/teacher_profile/Teacher/filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, teachers/TeachersPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/leave_history/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | teachers/TeacherDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/retrieveAll_teacher_name/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | hooks/useSchoolData | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_create/` | POST | SUPERADMIN, ADMIN | teachers/TeacherFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_delete/` | POST | SUPERADMIN, ADMIN | teachers/TeacherDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_document_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | teachers/TeacherDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_document_upload/` | POST | SUPERADMIN, ADMIN | teachers/TeacherDetailPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_login/` | POST | Public | - | Backend-Only API | n/a | Old per-role login; the app uses auth/login/. |
| Teachers | `/api/v1/teacher_profile/teacher_payment/create/` | POST | SUPERADMIN, ADMIN | teachers/TeacherSalaryTab | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_payment/delete/` | POST | SUPERADMIN, ADMIN | teachers/TeacherSalaryTab | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_payment/retrieve/` | POST | SUPERADMIN, ADMIN | teachers/TeacherSalaryTab | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_payment/update/` | POST | SUPERADMIN, ADMIN | teachers/TeacherSalaryTab | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_payment_report/create/` | POST | SUPERADMIN, ADMIN | teachers/TeacherSalaryTab | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_report/create/` | POST | SUPERADMIN, ADMIN | teachers/TeacherSalaryTab | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_retrieve/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/PersonalDashboards, leave/TeacherLeavePage, teachers/TeacherDetailPage (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teacher_update/` | POST | SUPERADMIN, ADMIN | teachers/TeacherFormPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Teachers | `/api/v1/teacher_profile/teachers-by-school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Teachers | `/api/v1/teacher_profile/year_rollover/` | POST | SUPERADMIN, ADMIN | teachers/TeacherRolloverPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/bus_create/` | POST | SUPERADMIN, ADMIN | transport/VehiclesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/bus_delete/` | POST | SUPERADMIN, ADMIN | transport/VehiclesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/bus_filter/` | POST | Public | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/bus_retrieve/` | POST | All 6 roles | dashboard/PersonalDashboards, transport/MyTransport | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/bus_retrieveAll_by_school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | dashboard/AdminDashboards, transport/VehiclesPage, transport/useTransport | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/bus_update/` | POST | SUPERADMIN, ADMIN | transport/VehiclesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/buslocation_create/` | POST | SUPERADMIN, ADMIN, DRIVER | transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/buslocation_delete/` | POST | SUPERADMIN, ADMIN | - | Not Implemented | Not tested | Positions belong to drivers; not deleted from the panel. |
| Transport | `/api/v1/school_bus/buslocation_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/buslocation_retrieve/` | POST | All 6 roles | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/buslocation_retrieveAll_by_school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/buslocation_retrieve_busid/` | POST | All 6 roles | transport/LiveLocationPage, transport/MyTransport | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/buslocation_update/` | POST | SUPERADMIN, ADMIN, DRIVER | - | Not Implemented | Not tested | buslocation_create/ creates or updates the single row per bus. |
| Transport | `/api/v1/school_bus/busstop_create/` | POST | SUPERADMIN, ADMIN | transport/RoutesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/busstop_delete/` | POST | SUPERADMIN, ADMIN | transport/RoutesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/busstop_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/busstop_retrieve/` | POST | All 6 roles | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/busstop_retrieveAll/` | POST | All 6 roles | transport/DriverPortal, transport/MyTransport, transport/useTransport | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/busstop_update/` | POST | SUPERADMIN, ADMIN | transport/RoutesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_atte_create/` | POST | SUPERADMIN, ADMIN, DRIVER | transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_atte_retrive_by_date/` | POST | All 6 roles | dashboard/PersonalDashboards, transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_atte_retrive_by_month/` | POST | All 6 roles | transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_atte_update/` | POST | SUPERADMIN, ADMIN, DRIVER | transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_attendance_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | transport/DriverAttendancePage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_buses/` | POST | All 6 roles | dashboard/PersonalDashboards, transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_create/` | POST | SUPERADMIN, ADMIN | transport/DriversPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_delete/` | POST | SUPERADMIN, ADMIN | transport/DriversPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Not Implemented | Not tested | Not needed: a list / filter endpoint already returns the same data. |
| Transport | `/api/v1/school_bus/driver_login/` | POST | Public | - | Backend-Only API | n/a | Old per-role login; the app uses auth/login/. |
| Transport | `/api/v1/school_bus/driver_retrieve/` | POST | All 6 roles | transport/DriverPortal | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_retrieveAll_by_school/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | transport/DriversPage, transport/useTransport | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/driver_update/` | POST | SUPERADMIN, ADMIN | transport/DriversPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/route_create/` | POST | SUPERADMIN, ADMIN | transport/RoutesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/route_delete/` | POST | SUPERADMIN, ADMIN | transport/RoutesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/route_filter/` | POST | SUPERADMIN, ADMIN, TEACHER, STAFF | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Transport | `/api/v1/school_bus/route_retrieve/` | POST | All 6 roles | - | Partially Implemented | Not tested | Only a service function or a permission / route check refers to it; no screen calls it. |
| Transport | `/api/v1/school_bus/route_retrieveAll/` | POST | All 6 roles | transport/DriverPortal, transport/MyTransport, transport/RoutesPage (+1) | Implemented but Not Integration-Tested | Not integration-tested |  |
| Transport | `/api/v1/school_bus/route_update/` | POST | SUPERADMIN, ADMIN | transport/RoutesPage | Implemented but Not Integration-Tested | Not integration-tested |  |
