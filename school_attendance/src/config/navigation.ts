/**
 * Every module of the app in one place: sidebar groups, routes, icons and access rules.
 *
 * Access rule of an item (all given conditions must hold):
 *  - roles:  the user's role is in the list
 *  - anyOf:  the role may call at least one backend endpoint starting with one of these
 *            prefixes (checked against ACCESS_POLICY, the copy of the backend role table)
 * SUPERADMIN passes every `anyOf` check, exactly like the backend.
 *
 * `batch` tells which delivery batch builds the screen. Until then the route shows a
 * "coming in batch N" page (no fake data).
 */
import type { LucideIcon } from 'lucide-react';
import {
  BookMarked,
  BookOpen,
  CalendarRange,
  Clock,
  Coffee,
  LayoutGrid,
  ListOrdered,
  Map as MapIcon,
  MapPin,
  MapPinned,
  Tags,
  UserPlus,
  BookUser,
  Building,
  Building2,
  Bus,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  DoorOpen,
  PartyPopper,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Library,
  Megaphone,
  NotebookPen,
  Package,
  ScanFace,
  ScrollText,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
  Wallet,
  UtensilsCrossed,
} from 'lucide-react';
import { canAny } from '@/auth/permissions';
import type { Role } from './roles';

export interface NavItem {
  key: string;
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
  batch: number;
  roles?: readonly Role[];
  anyOf?: readonly string[];
}

export interface NavGroup {
  key: string;
  label: string;
  items: NavItem[];
}

const STAFF_ROLES: readonly Role[] = ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF'];
const ADMIN_ROLES: readonly Role[] = ['SUPERADMIN', 'ADMIN'];
const ALL_ROLES: readonly Role[] = ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF', 'STUDENT', 'DRIVER'];

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'overview',
    label: 'Overview',
    items: [
      {
        key: 'dashboard',
        label: 'Dashboard',
        path: '/',
        icon: LayoutDashboard,
        description: 'Your overview and shortcuts.',
        batch: 1,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    key: 'platform',
    label: 'Super admin',
    items: [
      {
        key: 'trusts',
        label: 'Trusts',
        path: '/platform/trusts',
        icon: Landmark,
        description: 'Trusts that run the schools.',
        batch: 2,
        roles: ['SUPERADMIN'],
      },
      {
        key: 'schools',
        label: 'Schools',
        path: '/platform/schools',
        icon: Building2,
        description: 'School profiles: details, logo, location and status.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/school_retrive/'],
      },
      {
        key: 'school-admins',
        label: 'School admins',
        path: '/platform/admins',
        icon: UserCog,
        description: 'Admin accounts of each school.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/adm_filter/'],
      },
    ],
  },
  {
    key: 'setup',
    label: 'School setup',
    items: [
      {
        key: 'academic-years',
        label: 'Academic years',
        path: '/setup/academic-years',
        icon: CalendarRange,
        description: 'Academic years and the current year.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['marksheet/year_create/'],
      },
      {
        key: 'time-master',
        label: 'Time master',
        path: '/setup/time-master',
        icon: Clock,
        description: 'School day timings and periods per weekday.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/create/time-master/'],
      },
      {
        key: 'periods',
        label: 'Periods',
        path: '/setup/periods',
        icon: ListOrdered,
        description: 'Numbered periods with start and end times.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/create/period/'],
      },
      {
        key: 'break-times',
        label: 'Break times',
        path: '/setup/break-times',
        icon: Coffee,
        description: 'Breaks during the school day.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/create/break-time/'],
      },
      {
        key: 'leave-policies',
        label: 'Leave policies',
        path: '/setup/leave-policies',
        icon: CalendarDays,
        description: 'Yearly leave days per staff role.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/leave_policy_create/'],
      },
      {
        key: 'tab-access',
        label: 'Role & tab access',
        path: '/setup/tab-access',
        icon: LayoutGrid,
        description: 'Which modules each role sees.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['school/role/save/'],
      },
    ],
  },
  {
    key: 'masters',
    label: 'Masters',
    items: [
      { key: 'states', label: 'States', path: '/masters/states', icon: MapIcon, description: 'State master.', batch: 2, roles: ['SUPERADMIN'] },
      { key: 'districts', label: 'Districts', path: '/masters/districts', icon: MapPinned, description: 'Districts of each state.', batch: 2, roles: ['SUPERADMIN'] },
      { key: 'talukas', label: 'Talukas', path: '/masters/talukas', icon: MapPin, description: 'Talukas of each district.', batch: 2, roles: ['SUPERADMIN'] },
      {
        key: 'castes',
        label: 'Castes',
        path: '/masters/castes',
        icon: Tags,
        description: 'Caste list of the school.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['superuser/cast/create/'],
      },
      {
        key: 'religions',
        label: 'Religions',
        path: '/masters/religions',
        icon: Tags,
        description: 'Religion list of the school.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['superuser/religion/create/'],
      },
      {
        key: 'categories',
        label: 'Categories',
        path: '/masters/categories',
        icon: Tags,
        description: 'Category list of the school.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['superuser/category/create/'],
      },
    ],
  },
  {
    key: 'users',
    label: 'User management',
    items: [
      {
        key: 'create-user',
        label: 'Login account management',
        path: '/users/create',
        icon: UserPlus,
        description: 'Manage login accounts and credentials.',
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['auth/register/'],
      },
      {
        key: 'password-reset',
        label: 'Password reset',
        path: '/users/password-reset',
        icon: KeyRound,
        description: "Set a new password for a user who can't reset it by e-mail.",
        batch: 2,
        roles: ADMIN_ROLES,
        anyOf: ['auth/password/admin-reset/'],
      },
      {
        key: 'role-access',
        label: 'Role access',
        path: '/users/role-access',
        icon: ShieldCheck,
        description: 'What each role is allowed to do (from the backend role table).',
        batch: 2,
        roles: ADMIN_ROLES,
      },
    ],
  },
  {
    key: 'office',
    label: 'Office',
    items: [
      {
        key: 'front-office',
        label: 'Front office',
        path: '/front-office',
        icon: Building,
        description: 'Visitors, staff tours, donations, enquiries and school contact.',
        batch: 6,
        roles: STAFF_ROLES,
        anyOf: ['school/visitor/', 'school/tour-', 'school/donation/'],
      },
      {
        key: 'communication',
        label: 'Communication',
        path: '/communication',
        icon: Megaphone,
        description: 'School notices, notices to schools, teacher reporting and app versions.',
        batch: 6,
        roles: ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF', 'STUDENT'],
        anyOf: ['school/notice/', 'superuser/school_notice/', 'superuser/Treporting-', 'update_app/create'],
      },
    ],
  },
  {
    key: 'people',
    label: 'People',
    items: [
      {
        key: 'students',
        label: 'Students',
        path: '/students',
        icon: GraduationCap,
        description: 'Student profiles, promotion, bonafide, TC and food log.',
        batch: 3,
        roles: STAFF_ROLES,
        anyOf: ['student_prof/'],
      },
      {
        key: 'admissions',
        label: 'Admissions',
        path: '/admissions',
        icon: ClipboardList,
        description: 'Admission forms, brochure enquiries, brochure fees and payments.',
        batch: 3,
        roles: STAFF_ROLES,
        anyOf: ['student_addmission/', 'school_brochure/'],
      },
      {
        key: 'teachers',
        label: 'Teachers',
        path: '/teachers',
        icon: BookUser,
        description: 'Teacher profiles, documents, salary, leave balance and year rollover.',
        batch: 3,
        roles: STAFF_ROLES,
        anyOf: ['teacher_profile/'],
      },
      {
        key: 'staff',
        label: 'Staff',
        path: '/staff',
        icon: Users,
        description: 'Non-teaching staff.',
        batch: 3,
        roles: STAFF_ROLES,
        anyOf: ['staff/'],
      },
    ],
  },
  {
    key: 'academics',
    label: 'Academics',
    items: [
      {
        key: 'classrooms',
        label: 'Classrooms',
        path: '/classrooms',
        icon: DoorOpen,
        description: 'Classrooms, class teachers and class strength.',
        batch: 3,
        roles: STAFF_ROLES,
        anyOf: ['school_class/retrieve_all_classroom/', 'school_class/classroom_filter/', 'school_class/create_classroom/'],
      },
      {
        key: 'events',
        label: 'Events',
        path: '/events',
        icon: PartyPopper,
        description: 'School events with photo galleries.',
        batch: 3,
        roles: [...STAFF_ROLES, 'STUDENT'],
        anyOf: ['school_class/event_'],
      },
      {
        key: 'subjects',
        label: 'Subjects',
        path: '/subjects',
        icon: BookMarked,
        description: 'Subjects and teacher-subject-class assignments.',
        batch: 4,
        roles: STAFF_ROLES,
        anyOf: ['school_homework/subject_', 'school_homework/teacher-subject/'],
      },
      {
        key: 'timetable',
        label: 'Timetable',
        path: '/timetable',
        icon: CalendarRange,
        description: 'Weekly class, teacher and student timetables.',
        batch: 4,
        roles: [...STAFF_ROLES, 'STUDENT'],
        anyOf: ['school_homework/timetable/'],
      },
      {
        key: 'homework',
        label: 'Homework',
        path: '/homework',
        icon: BookOpen,
        description: 'Homework by class, subject and teacher; students see their own.',
        batch: 4,
        roles: [...STAFF_ROLES, 'STUDENT'],
        anyOf: ['school_homework/homework_'],
      },
      {
        key: 'exams',
        label: 'Exams & marksheets',
        path: '/exams',
        icon: FileSpreadsheet,
        description: 'Exams, subjects, marks entry, exam timetable and marksheet PDF.',
        batch: 4,
        roles: [...STAFF_ROLES, 'STUDENT'],
        anyOf: ['marksheet/'],
      },
      {
        key: 'daily-log',
        label: 'Daily teacher log',
        path: '/daily-log',
        icon: NotebookPen,
        description: 'Lecture descriptions and daily teacher records (PDF by date).',
        batch: 4,
        roles: STAFF_ROLES,
        anyOf: ['DT/'],
      },
      {
        key: 'college',
        label: 'College',
        path: '/college',
        icon: Landmark,
        description: 'College departments.',
        batch: 6,
        roles: STAFF_ROLES,
        anyOf: ['college/'],
      },
    ],
  },
  {
    key: 'attendance',
    label: 'Attendance & leave',
    items: [
      {
        key: 'student-attendance',
        label: 'Student attendance',
        path: '/attendance/students',
        icon: CalendarCheck,
        description: 'Class photo marking, daily view, monthly reports and history.',
        batch: 5,
        roles: ['SUPERADMIN', 'ADMIN', 'TEACHER', 'STAFF', 'STUDENT'],
        anyOf: ['student_attendance/'],
      },
      {
        key: 'teacher-attendance',
        label: 'Teacher attendance',
        path: '/attendance/teachers',
        icon: ScanFace,
        description: 'Check in / out with photo and attendance reports.',
        batch: 5,
        roles: STAFF_ROLES,
        anyOf: ['teach_atte/'],
      },
      {
        key: 'leave',
        label: 'Leave',
        path: '/leave',
        icon: CalendarDays,
        description: 'Teacher and student leave applications and approvals.',
        batch: 5,
        anyOf: ['leave_app/'],
      },
      {
        key: 'holidays',
        label: 'Holiday calendar',
        path: '/calendar',
        icon: CalendarRange,
        description: 'School holidays and events by month.',
        batch: 5,
        anyOf: ['school_leave_cal/'],
      },
    ],
  },
  {
    key: 'operations',
    label: 'Finance & operations',
    items: [
      {
        key: 'fees',
        label: 'Fees',
        path: '/fees',
        icon: Wallet,
        description: 'Fee structures, student fees, payments, receipts and collection report.',
        batch: 5,
        anyOf: ['feeStucture/'],
      },
      {
        key: 'transport',
        label: 'Transport',
        path: '/transport',
        icon: Bus,
        description: 'Vehicles, drivers, routes and stops, student transport, bus location and driver attendance.',
        batch: 6,
        roles: [...STAFF_ROLES, 'STUDENT', 'DRIVER'],
        anyOf: ['school_bus/'],
      },
      {
        key: 'library',
        label: 'Library',
        path: '/library',
        icon: Library,
        description: 'Book categories, books, issue and return.',
        batch: 6,
        anyOf: ['library/'],
      },
      {
        key: 'inventory',
        label: 'Inventory',
        path: '/inventory',
        icon: Package,
        description: 'Items, monthly stock in / use / waste, adjustments, usage and stock PDF.',
        batch: 6,
        roles: STAFF_ROLES,
        anyOf: ['item/items_name_retrieve/'],
      },
      {
        key: 'mess',
        label: 'Mess menu',
        path: '/mess',
        icon: UtensilsCrossed,
        description: 'Weekly mess menu.',
        batch: 6,
        anyOf: ['item/Daymenu/retrieve_All/'],
      },
    ],
  },
  {
    key: 'account',
    label: 'Account',
    items: [
      {
        key: 'profile',
        label: 'My profile',
        path: '/profile',
        icon: UserRound,
        description: 'Your account details and security.',
        batch: 1,
        roles: ALL_ROLES,
      },
      {
        key: 'change-password',
        label: 'Change password',
        path: '/change-password',
        icon: KeyRound,
        description: 'Change your password.',
        batch: 1,
        roles: ALL_ROLES,
      },
      {
        key: 'privacy',
        label: 'Privacy',
        path: '/privacy',
        icon: ShieldCheck,
        description: 'Your consents, a copy of your data and data deletion.',
        batch: 1,
        roles: ALL_ROLES,
      },
      {
        key: 'audit',
        label: 'Audit & requests',
        path: '/audit',
        icon: ScrollText,
        description: 'Audit log and data deletion requests.',
        batch: 7,
        roles: ADMIN_ROLES,
        anyOf: ['auth/audit-logs/'],
      },
    ],
  },
];

/** Modules up to this batch have real screens; later ones show "coming in batch N". */
export const CURRENT_BATCH = 7;

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

/** Always shown, whatever the role tab access says. */
export const ALWAYS_VISIBLE = new Set(['dashboard', 'profile', 'change-password', 'privacy']);

/**
 * Backend role table first; then, when set, the school's role tab access (`tabs`, see
 * auth/TabAccess.tsx) can hide more modules. It never shows a module the backend refuses.
 */
/**
 * Modules split out of an older menu item. A saved tab list (Role & tab access) that allows the
 * old item also allows these, so a school's saved setting keeps working after the split.
 */
export const TAB_ALIASES: Record<string, string> = {
  subjects: 'homework', // batch 4: "Subjects & homework" became Subjects, Timetable and Homework
  timetable: 'homework',
  holidays: 'leave', // batch 5: the holiday calendar moved out of "Leave"
  mess: 'inventory', // batch 6: the mess menu moved out of "Inventory & mess"
};

export function canSeeItem(role: Role | null | undefined, item: NavItem, tabs: readonly string[] | null = null): boolean {
  if (!role) return false;
  if (item.roles && !item.roles.includes(role)) return false;
  if (item.anyOf && !canAny(role, item.anyOf)) return false;
  if (tabs && !ALWAYS_VISIBLE.has(item.key) && !tabs.includes(item.key) && !(TAB_ALIASES[item.key] && tabs.includes(TAB_ALIASES[item.key]))) return false;
  return true;
}

/** Sidebar groups for a role (empty groups removed). */
export function navigationFor(role: Role | null | undefined, tabs: readonly string[] | null = null): NavGroup[] {
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => canSeeItem(role, item, tabs)) })).filter(
    (group) => group.items.length > 0,
  );
}

export function findNavItem(key: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.key === key);
}
