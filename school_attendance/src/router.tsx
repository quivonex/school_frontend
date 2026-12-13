import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppLayout } from '@/layout/AppLayout';
import { GuestOnly, RequireAuth, RequireEndpoint, RequireModule } from '@/auth/guards';
import { NAV_ITEMS } from '@/config/navigation';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ComingSoonPage } from '@/pages/ComingSoonPage';
import { PublicEnquiryPage } from '@/pages/public/PublicEnquiryPage';
import { PublicAdmissionPage } from '@/pages/public/PublicAdmissionPage';
import { EnquiryStatusPage } from '@/pages/public/EnquiryStatusPage';
import type { ReactNode } from 'react';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';
import { NotFoundPage } from '@/pages/errors/NotFoundPage';
import { RouteErrorPage } from '@/pages/errors/RouteErrorPage';
import { lazyNamed } from '@/utils/lazyNamed';

// Route-based code splitting: each page loads on first visit (see utils/lazyNamed.ts).
const AuditLogPage = lazyNamed(() => import('@/pages/audit/AuditLogPage'), 'AuditLogPage');
const DeletionRequestsPage = lazyNamed(() => import('@/pages/audit/DeletionRequestsPage'), 'DeletionRequestsPage');
const ProfilePage = lazyNamed(() => import('@/pages/account/ProfilePage'), 'ProfilePage');
const ChangePasswordPage = lazyNamed(() => import('@/pages/account/ChangePasswordPage'), 'ChangePasswordPage');
const PrivacyLayout = lazyNamed(() => import('@/pages/privacy/PrivacyLayout'), 'PrivacyLayout');
const ConsentPage = lazyNamed(() => import('@/pages/privacy/ConsentPage'), 'ConsentPage');
const MyDataPage = lazyNamed(() => import('@/pages/privacy/MyDataPage'), 'MyDataPage');
const DataDeletionPage = lazyNamed(() => import('@/pages/privacy/DataDeletionPage'), 'DataDeletionPage');
const TrustsPage = lazyNamed(() => import('@/pages/platform/TrustsPage'), 'TrustsPage');
const SchoolsPage = lazyNamed(() => import('@/pages/platform/SchoolsPage'), 'SchoolsPage');
const SchoolFormPage = lazyNamed(() => import('@/pages/platform/SchoolFormPage'), 'SchoolFormPage');
const SchoolDetailPage = lazyNamed(() => import('@/pages/platform/SchoolDetailPage'), 'SchoolDetailPage');
const SchoolAdminsPage = lazyNamed(() => import('@/pages/platform/SchoolAdminsPage'), 'SchoolAdminsPage');
const AcademicYearsPage = lazyNamed(() => import('@/pages/setup/AcademicYearsPage'), 'AcademicYearsPage');
const TimeMasterPage = lazyNamed(() => import('@/pages/setup/TimeMasterPage'), 'TimeMasterPage');
const PeriodsPage = lazyNamed(() => import('@/pages/setup/PeriodsPage'), 'PeriodsPage');
const BreakTimesPage = lazyNamed(() => import('@/pages/setup/BreakTimesPage'), 'BreakTimesPage');
const LeavePoliciesPage = lazyNamed(() => import('@/pages/setup/LeavePoliciesPage'), 'LeavePoliciesPage');
const TabAccessPage = lazyNamed(() => import('@/pages/setup/TabAccessPage'), 'TabAccessPage');
const DistrictsPage = lazyNamed(() => import('@/pages/masters/GeographyPages'), 'DistrictsPage');
const StatesPage = lazyNamed(() => import('@/pages/masters/GeographyPages'), 'StatesPage');
const TalukasPage = lazyNamed(() => import('@/pages/masters/GeographyPages'), 'TalukasPage');
const SchoolMastersPage = lazyNamed(() => import('@/pages/masters/SchoolMastersPage'), 'SchoolMastersPage');
const LoginAccountManagementPage = lazyNamed(() => import('@/pages/users/LoginAccountManagementPage'), 'LoginAccountManagementPage');
const PasswordResetPage = lazyNamed(() => import('@/pages/users/PasswordResetPage'), 'PasswordResetPage');
const RoleAccessPage = lazyNamed(() => import('@/pages/users/RoleAccessPage'), 'RoleAccessPage');
const StudentsPage = lazyNamed(() => import('@/pages/students/StudentsPage'), 'StudentsPage');
const StudentFormPage = lazyNamed(() => import('@/pages/students/StudentFormPage'), 'StudentFormPage');
const StudentDetailPage = lazyNamed(() => import('@/pages/students/StudentDetailPage'), 'StudentDetailPage');
const PromotionPage = lazyNamed(() => import('@/pages/students/PromotionPage'), 'PromotionPage');
const FoodLogPage = lazyNamed(() => import('@/pages/students/FoodLogPage'), 'FoodLogPage');
const CertificatesPage = lazyNamed(() => import('@/pages/students/CertificatesPage'), 'CertificatesPage');
const AdmissionsOverviewPage = lazyNamed(() => import('@/pages/admissions/AdmissionsOverviewPage'), 'AdmissionsOverviewPage');
const EnquiriesPage = lazyNamed(() => import('@/pages/admissions/EnquiriesPage'), 'EnquiriesPage');
const EnquiryDetailPage = lazyNamed(() => import('@/pages/admissions/EnquiryDetailPage'), 'EnquiryDetailPage');
const EnquiryFormPage = lazyNamed(() => import('@/pages/admissions/EnquiryFormPage'), 'EnquiryFormPage');
const ApplicationsPage = lazyNamed(() => import('@/pages/admissions/ApplicationsPage'), 'ApplicationsPage');
const ApplicationDetailPage = lazyNamed(() => import('@/pages/admissions/ApplicationDetailPage'), 'ApplicationDetailPage');
const ApplicationFormPage = lazyNamed(() => import('@/pages/admissions/ApplicationFormPage'), 'ApplicationFormPage');
const BrochureFeesPage = lazyNamed(() => import('@/pages/admissions/BrochureFeesPage'), 'BrochureFeesPage');
const PaymentsPage = lazyNamed(() => import('@/pages/admissions/PaymentsPage'), 'PaymentsPage');
const TeachersPage = lazyNamed(() => import('@/pages/teachers/TeachersPage'), 'TeachersPage');
const TeacherFormPage = lazyNamed(() => import('@/pages/teachers/TeacherFormPage'), 'TeacherFormPage');
const TeacherDetailPage = lazyNamed(() => import('@/pages/teachers/TeacherDetailPage'), 'TeacherDetailPage');
const TeacherRolloverPage = lazyNamed(() => import('@/pages/teachers/TeacherRolloverPage'), 'TeacherRolloverPage');
const DeductionsPage = lazyNamed(() => import('@/pages/teachers/DeductionsPage'), 'DeductionsPage');
const StaffPage = lazyNamed(() => import('@/pages/staff/StaffPage'), 'StaffPage');
const StaffFormPage = lazyNamed(() => import('@/pages/staff/StaffFormPage'), 'StaffFormPage');
const StaffDetailPage = lazyNamed(() => import('@/pages/staff/StaffDetailPage'), 'StaffDetailPage');
const ClassroomsPage = lazyNamed(() => import('@/pages/classrooms/ClassroomsPage'), 'ClassroomsPage');
const ClassroomDetailPage = lazyNamed(() => import('@/pages/classrooms/ClassroomDetailPage'), 'ClassroomDetailPage');
const EventsPage = lazyNamed(() => import('@/pages/events/EventsPage'), 'EventsPage');
const SubjectsPage = lazyNamed(() => import('@/pages/subjects/SubjectsPage'), 'SubjectsPage');
const AssignmentsPage = lazyNamed(() => import('@/pages/subjects/AssignmentsPage'), 'AssignmentsPage');
const HomeworkPage = lazyNamed(() => import('@/pages/homework/HomeworkPage'), 'HomeworkPage');
const TimetablePage = lazyNamed(() => import('@/pages/timetable/TimetablePage'), 'TimetablePage');
const ExamsPage = lazyNamed(() => import('@/pages/exams/ExamsPage'), 'ExamsPage');
const ExamDetailPage = lazyNamed(() => import('@/pages/exams/ExamDetailPage'), 'ExamDetailPage');
const ExamTimetablePage = lazyNamed(() => import('@/pages/exams/ExamTimetablePage'), 'ExamTimetablePage');
const MarksEntryPage = lazyNamed(() => import('@/pages/exams/MarksEntryPage'), 'MarksEntryPage');
const MarksheetsPage = lazyNamed(() => import('@/pages/exams/MarksheetsPage'), 'MarksheetsPage');
const DailyLogPage = lazyNamed(() => import('@/pages/dailylog/DailyLogPage'), 'DailyLogPage');
const DailyLogFormPage = lazyNamed(() => import('@/pages/dailylog/DailyLogFormPage'), 'DailyLogFormPage');
const StudentAttendancePage = lazyNamed(() => import('@/pages/attendance/StudentAttendancePage'), 'StudentAttendancePage');
const StudentAttendanceReportPage = lazyNamed(() => import('@/pages/attendance/StudentAttendanceReportPage'), 'StudentAttendanceReportPage');
const StudentAttendanceHistoryPage = lazyNamed(() => import('@/pages/attendance/StudentAttendanceHistoryPage'), 'StudentAttendanceHistoryPage');
const TeacherAttendancePage = lazyNamed(() => import('@/pages/attendance/TeacherAttendancePage'), 'TeacherAttendancePage');
const TeacherAttendanceDailyPage = lazyNamed(() => import('@/pages/attendance/TeacherAttendanceDailyPage'), 'TeacherAttendanceDailyPage');
const TeacherAttendanceReportPage = lazyNamed(() => import('@/pages/attendance/TeacherAttendanceReportPage'), 'TeacherAttendanceReportPage');
const TeacherAttendanceHistoryPage = lazyNamed(() => import('@/pages/attendance/TeacherAttendanceHistoryPage'), 'TeacherAttendanceHistoryPage');
const TeacherLeavePage = lazyNamed(() => import('@/pages/leave/TeacherLeavePage'), 'TeacherLeavePage');
const StudentLeavePage = lazyNamed(() => import('@/pages/leave/StudentLeavePage'), 'StudentLeavePage');
const HolidayCalendarPage = lazyNamed(() => import('@/pages/calendar/HolidayCalendarPage'), 'HolidayCalendarPage');
const FeesPage = lazyNamed(() => import('@/pages/fees/FeesPage'), 'FeesPage');
const FeeStructuresPage = lazyNamed(() => import('@/pages/fees/FeeStructuresPage'), 'FeeStructuresPage');
const FeeReportPage = lazyNamed(() => import('@/pages/fees/FeeReportPage'), 'FeeReportPage');
const TransportPage = lazyNamed(() => import('@/pages/transport/VehiclesPage'), 'TransportPage');
const DriversPage = lazyNamed(() => import('@/pages/transport/DriversPage'), 'DriversPage');
const RoutesPage = lazyNamed(() => import('@/pages/transport/RoutesPage'), 'RoutesPage');
const StudentTransportPage = lazyNamed(() => import('@/pages/transport/StudentTransportPage'), 'StudentTransportPage');
const LiveLocationPage = lazyNamed(() => import('@/pages/transport/LiveLocationPage'), 'LiveLocationPage');
const DriverAttendancePage = lazyNamed(() => import('@/pages/transport/DriverAttendancePage'), 'DriverAttendancePage');
const BooksPage = lazyNamed(() => import('@/pages/library/BooksPage'), 'BooksPage');
const LibraryIssuesPage = lazyNamed(() => import('@/pages/library/IssuesPage'), 'LibraryIssuesPage');
const LibraryReportsPage = lazyNamed(() => import('@/pages/library/ReportsPage'), 'LibraryReportsPage');
const LibraryCategoriesPage = lazyNamed(() => import('@/pages/library/CategoriesPage'), 'LibraryCategoriesPage');
const StockPage = lazyNamed(() => import('@/pages/inventory/StockPage'), 'StockPage');
const InventoryItemsPage = lazyNamed(() => import('@/pages/inventory/ItemsPage'), 'InventoryItemsPage');
const InventoryUsagePage = lazyNamed(() => import('@/pages/inventory/UsagePage'), 'InventoryUsagePage');
const MessMenuPage = lazyNamed(() => import('@/pages/mess/MessMenuPage'), 'MessMenuPage');
const VisitorsPage = lazyNamed(() => import('@/pages/office/VisitorsPage'), 'VisitorsPage');
const ToursPage = lazyNamed(() => import('@/pages/office/ToursPage'), 'ToursPage');
const DonationsPage = lazyNamed(() => import('@/pages/office/DonationsPage'), 'DonationsPage');
const ContactPage = lazyNamed(() => import('@/pages/office/ContactPage'), 'ContactPage');
const NoticesPage = lazyNamed(() => import('@/pages/communication/NoticesPage'), 'NoticesPage');
const PlatformNoticesPage = lazyNamed(() => import('@/pages/communication/PlatformNoticesPage'), 'PlatformNoticesPage');
const ReportingPage = lazyNamed(() => import('@/pages/communication/ReportingPage'), 'ReportingPage');
const AppVersionsPage = lazyNamed(() => import('@/pages/communication/AppVersionsPage'), 'AppVersionsPage');
const CollegePage = lazyNamed(() => import('@/pages/college/CollegePage'), 'CollegePage');
/** Account screens with their own routes below. */
const ACCOUNT_KEYS = new Set(['dashboard', 'profile', 'change-password', 'privacy']);

/** Module screens built so far (batches 2–6). Other modules show "coming in batch N". */
const SCREENS: Record<string, ReactNode> = {
  trusts: <TrustsPage />,
  schools: <SchoolsPage />,
  'school-admins': <SchoolAdminsPage />,
  'academic-years': <AcademicYearsPage />,
  'time-master': <TimeMasterPage />,
  periods: <PeriodsPage />,
  'break-times': <BreakTimesPage />,
  'leave-policies': <LeavePoliciesPage />,
  'tab-access': <TabAccessPage />,
  states: <StatesPage />,
  districts: <DistrictsPage />,
  talukas: <TalukasPage />,
  castes: <SchoolMastersPage kind="cast" />,
  religions: <SchoolMastersPage kind="religion" />,
  categories: <SchoolMastersPage kind="category" />,
  'create-user': <LoginAccountManagementPage />,
  'password-reset': <PasswordResetPage />,
  'role-access': <RoleAccessPage />,
  students: <StudentsPage />,
  admissions: <AdmissionsOverviewPage />,
  teachers: <TeachersPage />,
  staff: <StaffPage />,
  classrooms: <ClassroomsPage />,
  events: <EventsPage />,
  subjects: <SubjectsPage />,
  timetable: <TimetablePage />,
  homework: <HomeworkPage />,
  exams: <ExamsPage />,
  'daily-log': <DailyLogPage />,
  'student-attendance': <StudentAttendancePage />,
  'teacher-attendance': <TeacherAttendancePage />,
  leave: <TeacherLeavePage />,
  holidays: <HolidayCalendarPage />,
  fees: <FeesPage />,
  transport: <TransportPage />,
  library: <BooksPage />,
  inventory: <StockPage />,
  mess: <MessMenuPage />,
  'front-office': <VisitorsPage />,
  communication: <NoticesPage />,
  college: <CollegePage />,
  audit: <AuditLogPage />,
};

function guarded(moduleKey: string, element: ReactNode) {
  return <RequireModule moduleKey={moduleKey}>{element}</RequireModule>;
}

const moduleRoutes: RouteObject[] = NAV_ITEMS.filter((item) => !ACCOUNT_KEYS.has(item.key)).map((item) => ({
  path: item.path.replace(/^\//, ''),
  handle: { crumb: item.label },
  element: guarded(item.key, SCREENS[item.key] ?? <ComingSoonPage moduleKey={item.key} />),
}));

/** Sub-pages of the school module (same access rule as the Schools menu item). */
const schoolRoutes: RouteObject[] = [
  { path: 'platform/schools/new', handle: { crumb: 'New school' }, element: guarded('schools', <SchoolFormPage />) },
  { path: 'platform/schools/:id', handle: { crumb: 'School' }, element: guarded('schools', <SchoolDetailPage />) },
  { path: 'platform/schools/:id/edit', handle: { crumb: 'Edit school' }, element: guarded('schools', <SchoolFormPage />) },
];

/** Sub-pages of the batch 3 modules (same access rule as their menu item). */
const sub = (moduleKey: string, list: Array<[string, string, ReactNode, string?]>): RouteObject[] =>
  list.map(([path, crumb, element, endpoint]) => ({
    path,
    handle: { crumb },
    element: guarded(moduleKey, endpoint ? <RequireEndpoint url={endpoint}>{element}</RequireEndpoint> : element),
  }));

const batch3Routes: RouteObject[] = [
  ...sub('students', [
    ['students/new', 'Add student', <StudentFormPage />, 'student_prof/student_profile_create/'],
    ['students/promotion', 'Promotion', <PromotionPage />, 'student_prof/promote/'],
    ['students/food-log', 'Food log', <FoodLogPage />, 'student_prof/foodlog/login/'],
    ['students/certificates', 'Certificates', <CertificatesPage />, 'student_prof/bonafide_filter/'],
    ['students/:id', 'Student', <StudentDetailPage />, 'student_prof/student_retrieve/'],
    ['students/:id/edit', 'Edit student', <StudentFormPage />, 'student_prof/student_update/'],
  ]),
  ...sub('admissions', [
    ['admissions/enquiries', 'Enquiries', <EnquiriesPage />, 'school_brochure/brochure_filter/'],
    ['admissions/enquiries/new', 'New enquiry', <EnquiryFormPage />, 'school_brochure/retrieve_brochure_all/'],
    ['admissions/enquiries/:id', 'Enquiry', <EnquiryDetailPage />, 'school_brochure/retrieve_single/'],
    ['admissions/enquiries/:id/edit', 'Edit enquiry', <EnquiryFormPage />, 'school_brochure/update_brochure/'],
    ['admissions/applications', 'Admission forms', <ApplicationsPage />, 'student_addmission/admission_retrieve_All/'],
    ['admissions/applications/new', 'New admission form', <ApplicationFormPage />, 'student_addmission/admission_retrieve_All/'],
    ['admissions/applications/:id', 'Admission form', <ApplicationDetailPage />, 'student_addmission/admission_retrieve/'],
    ['admissions/applications/:id/edit', 'Edit admission form', <ApplicationFormPage />, 'student_addmission/admission_update/'],
    ['admissions/fees', 'Brochure fees', <BrochureFeesPage />, 'school_brochure/broucherFee_retrieveAll/'],
    ['admissions/payments', 'Payments', <PaymentsPage />, 'school_brochure/payment_retrieveAll/'],
  ]),
  ...sub('teachers', [
    ['teachers/new', 'Add teacher', <TeacherFormPage />, 'teacher_profile/teacher_create/'],
    ['teachers/rollover', 'Year rollover', <TeacherRolloverPage />, 'teacher_profile/year_rollover/'],
    ['teachers/deductions', 'Salary deductions', <DeductionsPage />, 'school_brochure/pf_deduction/create/'],
    ['teachers/:id', 'Teacher', <TeacherDetailPage />, 'teacher_profile/teacher_retrieve/'],
    ['teachers/:id/edit', 'Edit teacher', <TeacherFormPage />, 'teacher_profile/teacher_update/'],
  ]),
  ...sub('staff', [
    ['staff/new', 'Add staff', <StaffFormPage />, 'staff/staff/create/'],
    ['staff/:id', 'Staff member', <StaffDetailPage />, 'staff/staff/get/'],
    ['staff/:id/edit', 'Edit staff', <StaffFormPage />, 'staff/staff/update/'],
  ]),
  ...sub('classrooms', [['classrooms/:id', 'Classroom', <ClassroomDetailPage />, 'school_class/retrieve_classroom/']]),
];

/** Sub-pages of the batch 4 modules. */
const batch4Routes: RouteObject[] = [
  ...sub('subjects', [['subjects/assignments', 'Teacher assignments', <AssignmentsPage />, 'school_homework/teacher-subject/all/']]),
  ...sub('exams', [
    ['exams/timetable', 'Exam timetable', <ExamTimetablePage />, 'marksheet/exam_timetable_filter/'],
    ['exams/marks', 'Marks entry', <MarksEntryPage />, 'marksheet/marksheet_update/'],
    ['exams/marksheets', 'Marksheets', <MarksheetsPage />, 'marksheet/get_student_marksheet/'],
    ['exams/:id', 'Exam', <ExamDetailPage />, 'marksheet/marksheet_retrieveAll/'],
  ]),
  ...sub('daily-log', [
    ['daily-log/new', 'New entry', <DailyLogFormPage />, 'DT/dailyteacher/save/'],
    ['daily-log/:id/edit', 'Edit entry', <DailyLogFormPage />, 'DT/dailyteacher/save/'],
  ]),
];

/** Sub-pages of the batch 5 modules. */
const batch5Routes: RouteObject[] = [
  ...sub('student-attendance', [
    ['attendance/students/report', 'Monthly report', <StudentAttendanceReportPage />, 'student_attendance/student_att_by_std_div/'],
    ['attendance/students/history', 'Student history', <StudentAttendanceHistoryPage />, 'student_attendance/student_att_by_std_div/'],
  ]),
  ...sub('teacher-attendance', [
    ['attendance/teachers/daily', 'Daily', <TeacherAttendanceDailyPage />, 'teach_atte/tech_att_filter/'],
    ['attendance/teachers/report', 'Monthly report', <TeacherAttendanceReportPage />, 'teach_atte/tech_att_retrive_all/'],
    ['attendance/teachers/history', 'History', <TeacherAttendanceHistoryPage />, 'teach_atte/tech_att_retrive_by_month/'],
  ]),
  ...sub('leave', [['leave/students', 'Student leave', <StudentLeavePage />, 'leave_app/leave_retrieve_student/']]),
  ...sub('fees', [
    ['fees/structures', 'Fee structures', <FeeStructuresPage />, 'feeStucture/fee-structure-retrieve-all/'],
    // fee-history is open to students in the backend; the school-wide report is for staff only.
    ['fees/report', 'Collection report', <FeeReportPage />, 'feeStucture/fee-record/retrieve-all/'],
  ]),
];

/** Sub-pages of the batch 6 modules. */
/** Sub-pages of the batch 7 modules. */
const batch7Routes: RouteObject[] = [
  ...sub('audit', [['audit/deletion-requests', 'Data deletion requests', <DeletionRequestsPage />, 'auth/data-deletion/requests/']]),
];

const batch6Routes: RouteObject[] = [
  ...sub('transport', [
    ['transport/drivers', 'Drivers', <DriversPage />, 'school_bus/driver_retrieveAll_by_school/'],
    ['transport/routes', 'Routes & stops', <RoutesPage />, 'school_bus/route_filter/'],
    ['transport/students', 'Student transport', <StudentTransportPage />, 'student_prof/student_filter/'],
    ['transport/live', 'Bus location', <LiveLocationPage />, 'school_bus/bus_retrieveAll_by_school/'],
    ['transport/attendance', 'Driver attendance', <DriverAttendancePage />, 'school_bus/driver_attendance_filter/'],
  ]),
  ...sub('library', [
    ['library/issues', 'Issue & return', <LibraryIssuesPage />, 'library/issue/get-by-school/'],
    ['library/reports', 'Reports', <LibraryReportsPage />, 'library/issue/get-by-school/'],
    ['library/categories', 'Categories', <LibraryCategoriesPage />, 'library/category/get-by-school/'],
  ]),
  ...sub('inventory', [
    ['inventory/items', 'Items', <InventoryItemsPage />, 'item/items_name_retrieve/'],
    ['inventory/usage', 'Usage', <InventoryUsagePage />, 'item/item_used_data/'],
  ]),
  ...sub('front-office', [
    ['front-office/tours', 'Staff tours', <ToursPage />, 'school/tour-list/'],
    ['front-office/donations', 'Donations', <DonationsPage />, 'school/donation/list/'],
    ['front-office/contact', 'School contact', <ContactPage />, 'school_help/help_num_retrive/'],
  ]),
  ...sub('communication', [
    ['communication/platform', 'Platform notices', <PlatformNoticesPage />, 'superuser/school_notice/retrieve/'],
    ['communication/reporting', 'Teacher reporting', <ReportingPage />, 'superuser/Treporting-retrieveAll/'],
    ['communication/app-versions', 'App versions', <AppVersionsPage />, 'update_app/create/'],
  ]),
];

export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
      { path: '/forgot-password', element: <GuestOnly><ForgotPasswordPage /></GuestOnly> },
      { path: '/reset-password', element: <GuestOnly><ResetPasswordPage /></GuestOnly> },
      // Public admission pages (no login; the backend views are AllowAny)
      { path: '/enquiry/:schoolId', element: <PublicEnquiryPage /> },
      { path: '/apply/:schoolId', element: <PublicAdmissionPage /> },
      { path: '/enquiry-status', element: <EnquiryStatusPage /> },
      {
        path: '/',
        element: (
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'profile', handle: { crumb: 'My profile' }, element: <ProfilePage /> },
          { path: 'change-password', handle: { crumb: 'Change password' }, element: <ChangePasswordPage /> },
          {
            path: 'privacy',
            handle: { crumb: 'Privacy' },
            element: <PrivacyLayout />,
            children: [
              { index: true, element: <ConsentPage /> },
              { path: 'my-data', handle: { crumb: 'My data' }, element: <MyDataPage /> },
              { path: 'delete', handle: { crumb: 'Delete my data' }, element: <DataDeletionPage /> },
            ],
          },
          ...moduleRoutes,
          ...schoolRoutes,
          ...batch3Routes,
          ...batch4Routes,
          ...batch5Routes,
          ...batch6Routes,
          ...batch7Routes,
          { path: '403', handle: { crumb: 'Access denied' }, element: <ForbiddenPage /> },
          { path: '*', handle: { crumb: 'Not found' }, element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
