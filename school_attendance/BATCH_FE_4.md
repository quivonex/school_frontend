# Frontend batch 4: subjects, timetable, homework, exams, marks and daily teacher log

This is batch 4 of the 7-batch plan. The Django backend was not touched. Every screen calls real endpoints, and I checked each one against `school_homework/`, `marksheet/`, `Daily_Teacher/` (views, serializers, models) and `accounts/access_policy.py`. Batches 1–3 are unchanged, apart from the five small shared changes listed under "Modified".

Your batch 4 message stopped at "5. Marks and Marksheet Management – Implement: Examination". For that section I built what the approved plan says: marks entry and marksheet PDFs. The daily teacher log is built from the plan too.

## 1. Completed screens

### Subjects (`/subjects`): new menu item
| Screen | What it does |
|---|---|
| Subjects | Uses `subject_filter` with server pagination. You can search by name or code and filter active or deleted subjects. Create, edit and view details (which teachers and classes the subject is taught in). Delete is a soft delete. |
| Teacher assignments `/subjects/assignments` | Shows which teacher teaches which subject in which class. Filters: year, class, teacher and subject; there is also a search. Two views: a list, or **By class** cards. You can assign and edit; the duplicate check refuses the same teacher + subject + class twice. "Active" unticked removes an assignment (the backend has no delete). |

### Timetable (`/timetable`): new menu item
| Screen | What it does |
|---|---|
| Class timetable | Pick a year, then a class. You get a weekly grid: weekdays across the top, periods down the side. Break times appear as full-width striped rows, and every subject has its own colour. Each cell shows the subject, the teacher and the time. The time is shown only when that weekday's Time Master differs, e.g. a shorter Saturday. |
| Edit (admins) | Click a period to set or change its subject-teacher, chosen from the class's assignments. Two checks come from the backend data: the same subject-teacher can be used only **once per day per class** (model rule, so the editor blocks it), and the teacher may **already teach another class of the same year** in that period (a warning; you can still save). |
| Teacher timetable | The teacher's week across all their classes. Two lessons in the same period are marked **Clash**. Teachers see their own timetable first. |
| Student timetable | A student sees their own class's grid (read-only). |
| All | **Print** button. The grid scrolls sideways on phones while the period column stays visible. |

The grid comes from the existing **Periods**, **Break times** and **Time master** settings in School setup. Days are taken from the active Time Masters (Monday–Saturday if none are set).

### Homework (`/homework`)
| Screen | What it does |
|---|---|
| Homework list (staff) | Uses `homework_filter` with server pagination. Filters: year, class, subject, teacher (teachers get an "Only mine" switch), not yet due / past due, an assigned-date range, and a search in the text. |
| Add / edit | Year → standard → division, subject, teacher (admins only; a teacher is always themselves), assigned date, due date and the homework text. A due date before the assigned date is refused. For a teacher, the subject list shows their own subjects in that class, unless they are the class teacher. Teachers can edit only their own homework. |
| View | Shows the full homework text, its dates and the teacher. |
| **My homework** (students) | Cards for the student's own class: To do / Past / All, a subject filter and a search. Each card shows "Due today" or "Upcoming". |

### Exams & marksheets (`/exams`)
| Screen | What it does |
|---|---|
| Exams | Exams of the chosen academic year, each with its dates, status (Upcoming / In progress / Completed) and number of papers. Create and edit. Unticking "Active" hides an exam (there is no delete). Students see the exams that have papers for their class. |
| Exam page `/exams/:id` | **Papers**: the exam subjects per class, each with a name (Theory / Practical…), a type, one or more subjects and total marks. You can add a paper to several divisions at once, edit it, or delete it (soft delete). **Exam timetable**: standard → paper → subject, then date, start and end time, and marks. It checks that the end time is after the start time, warns when a date falls outside the exam dates, and blocks a date already used by another paper (backend rule). |
| Exam timetable `/exams/timetable` | Every paper with its date and time, filtered by year, exam, standard and date range. Students see only their own standard. |
| Marks entry `/exams/marks` | Pick a year, exam, class and subject. You get one row per student and one column per paper (Theory, Practical…), plus a total column. Saved marks are filled in. Each mark must be a whole number from 0 to the paper's total. Changed cells are highlighted, and Enter jumps to the next student. Only changed marks are saved. Teachers see only the subjects they may mark: as class teacher, all subjects; otherwise their assigned subjects (the backend checks this too). |
| Marksheets `/exams/marksheets` | Staff pick an exam and a class, then download each student's marksheet PDF. Students get **My marksheet**: a PDF for each exam. |

### Daily teacher log (`/daily-log`)
| Screen | What it does |
|---|---|
| Log | Entries by date, filtered by teacher (teachers see only their own) and a date range. Each entry shows lectures taken and off. You can view all details, download the **PDF**, edit or delete (soft delete). |
| New / edit entry | Date, teacher and a "Special today" note, then the lectures. Each lecture has a number, a class (with suggestions) and a subject. You can mark it off with a reason, or fill in chapter, learning outcomes, methods, aids, teacher/student activity and assessment. **From timetable** fills in the teacher's lectures for that weekday. Lecture numbers must be unique. If an entry already exists for that date, the form links to it instead of making a second one. |

## 2. New and modified files

**New (32):**
```
src/api/academics.ts  exams.ts  dailyLog.ts
src/hooks/useAcademics.ts            subjects, assignments, the signed-in student / teacher, subject colours
src/pages/subjects/   SubjectsPage, AssignmentsPage, SubjectTabs
src/pages/timetable/  TimetablePage, TimetableGrid, CellEditor, useSchoolTimes, gridLayout.ts, gridLayout.test.ts
src/pages/homework/   HomeworkPage, StudentHomework, homeworkRules.ts, homeworkRules.test.ts
src/pages/exams/      ExamsPage, ExamDetailPage, PaperEditor, PaperDateEditor, ExamTimetablePage,
                      MarksEntryPage, MarksheetsPage, ExamTabs, examRules.ts, examRules.test.ts
src/pages/dailylog/   DailyLogPage, DailyLogFormPage, lectureRules.ts, lectureRules.test.ts
BATCH_FE_4.md
```

**Modified (6):**
| File | Change |
|---|---|
| `src/config/navigation.ts` | The old "Subjects & homework" item is split into **Subjects**, **Timetable** and **Homework**. Timetable and Homework are also shown to students. `CURRENT_BATCH = 4`. New `TAB_ALIASES`: a school's saved Role & tab access that allowed the old "homework" tab also allows Subjects and Timetable, so nothing disappears after the update. |
| `src/pages/setup/TabAccessPage.tsx` | Shows Subjects / Timetable ticked when the saved list has the old "homework" tab. |
| `src/config/navigation.test.ts` | Batch 4 menu and saved-tab tests. |
| `src/components/data/useClientTable.ts` | Also returns `filtered` (all rows after search), used by the "By class" view. Additive. |
| `src/router.tsx` | Batch 4 screens and sub-routes, each guarded by the endpoint it needs. |
| `FRONTEND_PLAN.md` | Batch 4 marked delivered, batch 5 next. |

## 3. API integration summary

| Area | Endpoints | Notes |
|---|---|---|
| Subjects | `school_homework/subject_retrieveAll/`, `subject_filter/` (page), `subject_retrieve/`, `subject_create/`, `subject_update/`, `subject_delete/` (soft) | |
| Teacher assignments | `teacher-subject/all/`, `teacher-subject/retrieve_class/`, `teacher-subject/create/`, `teacher-subject/update/` (always sends teacher, subject, classroom) | |
| Homework | `homework_filter/` (page; filtered by `classroom__school`), `homework_retrieve_id/`, `homework_create/`, `homework_update/`, `homework_retrieve_classroom_id/` (students) | After create, one `homework_update` sets the school (see issue 1). |
| Class timetable | `timetable/list/`, `timetable/list/App/` (students), `timetable/retrive_teacher/`, `timetable/create/`, `timetable/update/` | `period_detail = {period_number, start_time, end_time}`, the same shape as a Time Master period. |
| School times | `school/list/period/`, `school/list/break-time/`, `school/list/time-master/` (batch 2 API) | |
| Exams | `marksheet/exam_retrieveAll/`, `exam_retrieve/`, `exam_create/`, `exam_update/`, `year_retrieveAll/`, `year_current/` | |
| Papers | `examsub_retrieveAll/`, `examsub_create/` (one per division), `examsub_update/`, `examsub_delete/` (soft) | |
| Exam timetable | `exam_timetable_filter/`, `timetable_create/`, `timetable_update/` | |
| Marks | `marksheet_retrieveAll/` (`Term_Exam`, `Subject`), `marksheet_update/` (`exam_id`, `marks_data`) | Only this exam's papers are shown (the reply holds marks of every exam for the subject). |
| Marksheet PDF | `get_student_marksheet/` (`student_id`, `exam`) | |
| Daily log | `DT/dailyteacher/filter/` (page), `detail/`, `retriveByDate/`, `save/`, `delete/` (soft), `retriveByDatePDF/` | |

`get_pdf_std_marksheet/` (gap 4 in the plan) is **not used**: it is a test view that expects raw HTML and reads fields that don't exist (issue 12).

## 4. Role-wise access

| Module / action | SUPERADMIN / ADMIN | TEACHER | STAFF | STUDENT | DRIVER |
|---|---|---|---|---|---|
| Subjects and assignments: view | ✓ | ✓ | ✓ | – | – |
| Subjects and assignments: create / edit / delete | ✓ | – | – | – | – |
| Class and teacher timetable: view | ✓ | ✓ (own first) | ✓ | – | – |
| Timetable: set / change periods | ✓ | – | – | – | – |
| Student timetable (own class) | – | – | – | ✓ | – |
| Homework: list | ✓ | ✓ | ✓ | – | – |
| Homework: add / edit | ✓ | own only | – | – | – |
| My homework | – | – | – | ✓ | – |
| Exams: list | ✓ | ✓ | ✓ | ✓ (own class) | – |
| Exams: create / edit, papers, exam timetable entries | ✓ | – | – | – | – |
| Exam page | ✓ | ✓ | ✓ | – | – |
| Exam timetable | ✓ | ✓ | ✓ | ✓ (own standard) | – |
| Marks entry | ✓ | class teacher or subject teacher | – | – | – |
| Marksheet PDF | ✓ | ✓ | ✓ | own only | – |
| Daily log: view and PDF | ✓ | own | ✓ | – | – |
| Daily log: add / edit / delete | ✓ | own only | – | – | – |

**How access is controlled:**
- **Menus, buttons and routes** come from the role table. A typed URL the role can't use shows the 403 page.
- **Teachers** send only their own teacher id (backend rule).
- **Students** send only their own student id, taken from the login's `profile_id`. The student's class is read with `student_retrieve`.
- **Data from other schools.** Some timetable replies can include other schools' or years' data (see issue 4), so they are filtered to the chosen classroom. Records of another school are refused on detail pages.

## 5. Install and run
```bash
npm install            # no new packages in this batch
npm run dev
npm run typecheck && npm run lint && npm test && npm run build
```

## 6. Checks run here
| Check | Result |
|---|---|
| TypeScript strict type check (with my type stubs) | **0 errors.** The only messages are 56 "implicit any" warnings on event handlers, caused by the stubs; the real React types remove them. |
| esbuild bundle of `src/main.tsx` | **OK**. It found a real problem, since fixed: `timetableGrid.ts` and `TimetableGrid.tsx` differed only by case, which breaks on macOS and Windows. The helper file is now `gridLayout.ts`. No other file pairs clash by case. |
| Logic tests in Node (16 files, one at a time) | **80 / 80 pass.** 17 are new: timetable grid, exam rules, marks limits, homework dates, lecture rules, menu and saved tabs. |
| Tailwind 4 compile | **OK**, including the striped break rows. I also improved the class scanner in my check script. |
| Chromium preview, 14 screens with sample API replies (desktop and 390 px) | **No runtime errors.** I reviewed the class, teacher and student timetables, marks entry, the exam page, assignments, student homework and the daily log form. |

**Not run here:** `npm run lint` (ESLint plugins can't be installed), the Testing-Library component tests, `vite build`, and anything against a live backend.

Please run `npm run typecheck && npm run lint && npm test && npm run build` and send the output.

## 7. Manual testing checklist
- [ ] **Admin: subjects.** Add subjects with codes. Delete one; it moves to "Deleted".
- [ ] **Admin: assignments.** Assign subjects to teachers for 5 A. A duplicate is refused. The "By class" view shows them.
- [ ] **Setup.** Check that Periods, Break times and Time master exist.
- [ ] **Timetable.**
  - [ ] Open class 5 A and fill periods.
  - [ ] The same subject-teacher twice on one day is blocked.
  - [ ] A teacher already in 6 A at that period shows the warning.
  - [ ] Change a period. Print.
- [ ] **Teacher login: timetable.** "My timetable" shows lessons across classes. A double-booked period shows "Clash".
- [ ] **Homework.**
  - [ ] As a teacher, add homework; the subject list shows only your subjects. A due date before the assigned date is refused.
  - [ ] Edit your homework. Another teacher's homework has no edit button.
- [ ] **Student login.**
  - [ ] Timetable and Homework appear in the menu. My timetable and My homework show only the student's class.
  - [ ] Exams → Exam timetable shows only their standard. My marksheet downloads a PDF.
- [ ] **Exams.**
  - [ ] Create "Unit test 2" for the current year.
  - [ ] Add papers: Science Theory 30 + Practical 10 for 5 A and 5 B at once.
  - [ ] Add timetable entries. A second paper on the same date is refused. The end time must be after the start time.
- [ ] **Marks entry.**
  - [ ] Unit test 2 → 5 A → Science. Type marks (Enter moves down). 31 out of 30 is refused. Save, then reload: the marks are there.
  - [ ] As a teacher who is not the class or subject teacher, the subject is not offered, and the backend refuses it too.
- [ ] **Marksheets.** Download a PDF for a student with marks. A student without marks shows "No marks found".
- [ ] **Daily log.**
  - [ ] Teacher → New entry → "From timetable" fills today's lectures. Mark one off with a reason, fill details, save.
  - [ ] PDF downloads. Edit, delete.
  - [ ] A second entry for the same date links to the existing one.
- [ ] **Role & tab access.** A role whose saved list had "Subjects & homework" still sees Subjects, Timetable and Homework.
- [ ] **Mobile (390 px).** Timetable scrolls sideways with the period column fixed; marks entry scrolls sideways; dialogs fit.

## 8. Missing APIs and backend issues (not changed; for your decision)

**Backend issues found:**
1. **`homework_create/` does not save the school.** Homework is created with `school = NULL`. `homework_retrieveAll/` and the student endpoint `homework_retrieve_classroom_id/` filter by school, so new homework would never reach students.
   - Workaround: after creating, the UI sends one `homework_update` with the school (a supported field).
   - Fix: set `school=school` in the view's `objects.create(...)`.
2. **`homework_retrieve_classroom_id/` uses `Classroom.objects.get(standard, division, school)` without a year.** Once next year's classrooms exist (e.g. after promotion), it returns **500 (MultipleObjectsReturned)**, and students' "My homework" breaks.
   - Fix: use `get_classroom(..., academic_year)` like `homework_create`.
3. **`SchoolScopedManager` also returns rows with no school.** Old homework (issue 1) is therefore visible to every school's staff through `homework_filter`. New homework gets its school via the workaround. Existing rows need a one-off data fix.
4. **`timetable/list/` and `timetable/list/App/` filter only by standard + division.** `TimetableEntry` has no school and no scoped manager, so they return other schools' and other years' timetables. The UI keeps only the selected classroom's rows, but the data still leaves the server.
   - Fix: filter by `classroom_id`, or by classroom school + year.
5. **The model rule `unique_together(classroom, day, teacher_subject)` means a subject-teacher can appear only once per day in a class**, so double periods are impossible. The editor explains this before saving.
6. **Exam timetable `exam_date` is `unique=True` over the whole table**: one paper per date across *all* exams, standards and schools. This blocks normal timetables (two standards writing on the same day).
   - Fix: drop `unique=True` (or make it unique with exam + standard + start time). Until then, the UI blocks duplicate dates it can see and shows the backend error for others.
7. **`examsub_update/` crashes (TypeError) when `subjects` is not sent.** The UI always sends it.
8. **`timetable_retrieve/` (exam) expects a `pk` URL argument that the route doesn't pass**, so it always fails. It isn't used.
9. **Marks are not validated on the backend.** Negative values or more than the paper total are accepted. The UI checks 0..total.
   - Marks are saved without a school.
   - There is no way to delete a mark: emptying a cell keeps the old value, and the UI says so.
10. **`homework_update/` does not check ownership.** A teacher can edit another teacher's homework by leaving `teacher` out of the body. The UI shows edit only on the teacher's own homework.
11. **Daily log PDF (`retriveByDatePDF/`):**
    - It looks up the teacher as `teacherProfile(id=instance.school_id)`, so it shows the wrong teacher's name or fails with 404.
    - With no record for the date it fails with 500.
    - Fix: `id=instance.teacher_id`, and return 404 when `instance` is None.
12. **`get_pdf_std_marksheet/` is a test view.** It takes raw HTML from the request and uses `subject_name` / `mark_obtained` fields that don't exist. I suggest removing the route.
13. **Marksheet PDF percentage is based only on papers that have marks.** A paper with no marks entered doesn't lower the percentage.

**Missing APIs (left out rather than invented):**
- **Delete endpoints are missing** for:
  - timetable entries (a period can be changed but not cleared)
  - homework
  - teacher assignments (deactivate instead)
  - exams (deactivate instead)
  - exam timetable rows
  - marks
- **No on-screen results view.** The only per-student result is the marksheet PDF; there is no endpoint for "all marks of a student in an exam" or a class result summary.
- **No timetable endpoint by school or year, and no bulk create**, so a timetable is filled one period at a time.
- **Saved tab lists can't hide Subjects or Timetable on their own** while the old "homework" tab is ticked (`TAB_ALIASES` keeps them visible). If the backend ever needs per-tab hiding of these, the saved lists should be re-saved with the new keys.

**Waiting for your approval:** batch 5 (student attendance, teacher attendance, leave, holiday calendar, fees).
