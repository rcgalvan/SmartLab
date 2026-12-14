import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  DB,
  subscribeDB,
  getActiveSchoolYear,
  getActiveSemester,
  getAssignedFaculty,
  getFacultySubjects,
} from "../../dataLayer";
import Sidebar from "../../components/Sidebar";
import BackButton from "../../components/common/BackButton";
import SchoolYearFilter from "../../components/common/SchoolYearFilter";
import AppIcon from "../../components/common/AppIcon";
import { useRouter } from "../../hooks/useRouter";
import { ROUTES, ROLE_HOME } from "../../routes/routeConfig";
import {
  ADMIN_SIDEBAR_ITEMS,
  INSTRUCTOR_SIDEBAR_ITEMS,
  getSuperAdminSidebarItems,
} from "../../constants/sidebarConfig";
import { extractYearAndSemester, sortCurriculumSubjects } from "../../utils/curriculumUtils";
import { formatLastFirstMiddle, compareByLastName } from "../../utils/nameFormat";

function normalizeDate(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function inDateRange(val, fromStr, toStr) {
  if (!fromStr && !toStr) return true;
  const d = normalizeDate(val);
  if (!d) return false;
  if (fromStr) {
    const from = new Date(`${fromStr}T00:00:00`);
    if (d < from) return false;
  }
  if (toStr) {
    const to = new Date(`${toStr}T23:59:59.999`);
    if (d > to) return false;
  }
  return true;
}

function csvEscape(value) {
  const str = value == null ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename, headers, rows) {
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) => row.map(csvEscape).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AcademicReportsPage({ user, setPage, sidebar }) {
  const router = useRouter();
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeDB(() => setTick((t) => t + 1));
    return unsub;
  }, []);

  const isSuperAdmin = user?.role === "super_admin";
  const isAdmin = user?.role === "admin";
  const isInstructor = user?.role === "instructor";
  const isAdminOrSuper = isAdmin || isSuperAdmin;

  const activeSY = getActiveSchoolYear();
  const activeSemester = getActiveSemester();
  const filterSY = activeSY?.id || "";

  const [activeTab, setActiveTab] = useState(
    isSuperAdmin ? "account_inventory" : isAdmin ? "section_coverage" : "completion"
  );
  const [filterSubjectId, setFilterSubjectId] = useState("");
  const [filterInstructorId, setFilterInstructorId] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");

  const handleNav = (target) => {
    if (setPage) {
      setPage(target);
      return;
    }
    if (!router?.navigate) return;
    if (target === "logout") {
      router.navigate(ROUTES.LOGIN);
      return;
    }
    if (target === "reports") {
      router.navigate(
        isSuperAdmin
          ? ROUTES.SUPER_ADMIN.REPORTS
          : isAdmin
          ? ROUTES.ADMIN.REPORTS
          : ROUTES.INSTRUCTOR.REPORTS
      );
      return;
    }
    if (isSuperAdmin) {
      const map = {
        dashboard: ROUTES.SUPER_ADMIN.DASHBOARD,
        accounts: ROUTES.SUPER_ADMIN.ACCOUNTS,
        "academic-term": ROUTES.SUPER_ADMIN.ACADEMIC_TERM,
        history: ROUTES.SUPER_ADMIN.AUDIT,
      };
      if (map[target]) router.navigate(map[target]);
    } else if (isAdmin) {
      const map = {
        dashboard: ROUTES.ADMIN.DASHBOARD,
        instructors: ROUTES.ADMIN.INSTRUCTORS,
        subjects: ROUTES.ADMIN.SUBJECTS,
        students: ROUTES.ADMIN.STUDENTS,
        imports: ROUTES.ADMIN.IMPORTS,
        topics: ROUTES.ADMIN.TOPICS,
      };
      if (map[target]) router.navigate(map[target]);
    } else if (isInstructor) {
      const map = {
        dashboard: ROUTES.INSTRUCTOR.DASHBOARD,
        subjects: ROUTES.INSTRUCTOR.SUBJECTS,
        manuals: ROUTES.INSTRUCTOR.MANUALS,
        topics: ROUTES.INSTRUCTOR.TOPICS,
        submissions: ROUTES.INSTRUCTOR.SUBMISSIONS,
        "import-classlist": ROUTES.INSTRUCTOR.IMPORT_CLASS_LIST,
        "import-history": ROUTES.INSTRUCTOR.IMPORT_HISTORY,
        students: ROUTES.INSTRUCTOR.STUDENTS,
      };
      if (map[target]) router.navigate(map[target]);
    }
  };

  const defaultSidebar =
    sidebar ||
    (isSuperAdmin
      ? getSuperAdminSidebarItems()
      : isAdmin
      ? ADMIN_SIDEBAR_ITEMS
      : INSTRUCTOR_SIDEBAR_ITEMS);

  const accessibleSubjects = useMemo(() => {
    const base = isInstructor
      ? getFacultySubjects(user?.id, filterSY || undefined)
      : (DB.subjects || []).filter(
          (s) => !s.schoolYearId || !filterSY || String(s.schoolYearId) === String(filterSY)
        );
    return sortCurriculumSubjects(base);
  }, [isInstructor, user?.id, filterSY, DB.subjects, DB.subjectAssignments]);

  const instructorOptions = useMemo(() => {
    const users = (DB.users || []).filter((u) => u.role === "instructor");
    return users.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [DB.users]);

  const sectionOptions = useMemo(() => {
    const set = new Set();
    (DB.enrollments || []).forEach((e) => {
      if (e.section) set.add(e.section);
    });
    (DB.users || []).forEach((u) => {
      if (u.role === "student" && u.section) set.add(u.section);
    });
    return Array.from(set).sort();
  }, [DB.enrollments, DB.users]);

  const filteredSubjects = useMemo(() => {
    return accessibleSubjects.filter((s) => {
      if (filterSubjectId && String(s.id) !== String(filterSubjectId)) return false;
      if (filterInstructorId && isAdminOrSuper) {
        const assignedList = (DB.subjectAssignments || []).filter(
          (a) =>
            String(a.subjectId) === String(s.id) &&
            (!a.schoolYearId || String(a.schoolYearId) === String(filterSY))
        );
        const matchAssigned = assignedList.some(
          (a) => String(a.facultyId) === String(filterInstructorId)
        );
        const matchLegacy = String(s.instructorId) === String(filterInstructorId);
        if (!matchAssigned && !matchLegacy) return false;
      }
      return true;
    });
  }, [accessibleSubjects, filterSubjectId, filterInstructorId, filterSY, isAdminOrSuper, DB.subjectAssignments]);

  const filteredSubjectIds = useMemo(
    () => new Set(filteredSubjects.map((s) => String(s.id))),
    [filteredSubjects]
  );

  const studentMap = useMemo(() => {
    const m = new Map();
    (DB.users || []).forEach((u) => {
      if (u.role === "student") m.set(String(u.id), u);
    });
    return m;
  }, [DB.users]);

  const filteredEnrollments = useMemo(() => {
    return (DB.enrollments || []).filter((e) => {
      if (!filteredSubjectIds.has(String(e.subjectId))) return false;
      if (filterSY && e.schoolYearId && String(e.schoolYearId) !== String(filterSY)) return false;
      const stu = studentMap.get(String(e.studentId));
      const sec = e.section || stu?.section || "";
      if (filterSection && sec !== filterSection) return false;
      return true;
    });
  }, [DB.enrollments, filteredSubjectIds, filterSY, filterSection, studentMap]);

  const filteredSubmissions = useMemo(() => {
    return (DB.submissions || []).filter((sub) => {
      const topic = (DB.topics || []).find((t) => String(t.id) === String(sub.topicId));
      const subjId = sub.subjectId || topic?.subjectId;
      if (subjId && !filteredSubjectIds.has(String(subjId))) return false;
      if (!subjId && isInstructor) return false;
      const stu = studentMap.get(String(sub.studentId));
      const sec = sub.section || stu?.section || "";
      if (filterSection && sec !== filterSection) return false;
      const ts = sub.submittedAt || sub.updatedAt || sub.createdAt;
      if ((dateFrom || dateTo) && !inDateRange(ts, dateFrom, dateTo)) return false;
      return true;
    });
  }, [DB.submissions, DB.topics, filteredSubjectIds, isInstructor, studentMap, filterSection, dateFrom, dateTo]);

  const completionRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredSubjects
      .map((subj) => {
        const sid = String(subj.id);
        const enrolled = filteredEnrollments.filter((e) => String(e.subjectId) === sid);
        const enrolledCount = enrolled.length;
        const manuals = (DB.manuals || []).filter((m) => String(m.subjectId) === sid);
        const publishedManuals = manuals.filter((m) => m.published);
        const subjSubs = filteredSubmissions.filter((sub) => {
          const t = (DB.topics || []).find((tp) => String(tp.id) === String(sub.topicId));
          return String(sub.subjectId || t?.subjectId || "") === sid;
        });

        const prelabDone = subjSubs.filter(
          (s) => s.phase === "prelab" && ["submitted", "graded", "completed"].includes(s.status)
        ).length;
        const inlabDone = subjSubs.filter(
          (s) => s.phase === "inlab" && ["submitted", "graded", "completed"].includes(s.status)
        ).length;
        const postlabDone = subjSubs.filter(
          (s) => s.phase === "postlab" && ["submitted", "graded", "completed"].includes(s.status)
        ).length;

        const expected = Math.max(enrolledCount * Math.max(publishedManuals.length, 1), 1);
        const preRate = enrolledCount > 0 ? Math.min(100, Math.round((prelabDone / expected) * 100)) : 0;
        const postRate = enrolledCount > 0 ? Math.min(100, Math.round((postlabDone / expected) * 100)) : 0;
        const overallRate = enrolledCount > 0 ? Math.round((preRate + postRate) / 2) : 0;

        return {
          id: subj.id,
          code: subj.code,
          title: subj.title || subj.name,
          enrolledCount,
          publishedManuals: publishedManuals.length,
          prelabDone,
          inlabDone,
          postlabDone,
          preRate,
          postRate,
          overallRate,
        };
      })
      .filter(
        (r) =>
          !q ||
          (r.code || "").toLowerCase().includes(q) ||
          (r.title || "").toLowerCase().includes(q)
      );
  }, [filteredSubjects, filteredEnrollments, filteredSubmissions, DB.manuals, DB.topics, search]);

  const performanceRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byStudent = new Map();

    filteredEnrollments.forEach((e) => {
      const sid = String(e.studentId);
      const stu = studentMap.get(sid);
      if (!byStudent.has(sid)) {
        byStudent.set(sid, {
          studentId: sid,
          name: stu?.name || e.studentName || "Unknown Student",
          section: e.section || stu?.section || "—",
          subjectsCount: 0,
          submissions: [],
        });
      }
      byStudent.get(sid).subjectsCount += 1;
    });

    filteredSubmissions.forEach((sub) => {
      const sid = String(sub.studentId);
      const stu = studentMap.get(sid);
      if (!byStudent.has(sid)) {
        byStudent.set(sid, {
          studentId: sid,
          name: stu?.name || sub.studentName || "Unknown Student",
          section: sub.section || stu?.section || "—",
          subjectsCount: 1,
          submissions: [],
        });
      }
      byStudent.get(sid).submissions.push(sub);
    });

    return Array.from(byStudent.values())
      .map((entry) => {
        const graded = entry.submissions.filter(
          (s) => s.status === "graded" || typeof s.score === "number"
        );
        const pending = entry.submissions.filter((s) => s.status === "submitted");
        let avgPct = null;
        if (graded.length > 0) {
          const totalPct = graded.reduce((acc, s) => {
            const max = Number(s.maxScore || s.totalPoints || 100);
            const sc = Number(s.score || 0);
            return acc + (max > 0 ? (sc / max) * 100 : 0);
          }, 0);
          avgPct = Math.round(totalPct / graded.length);
        }
        return {
          ...entry,
          totalSubmissions: entry.submissions.length,
          gradedCount: graded.length,
          pendingCount: pending.length,
          avgPct,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.section.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredEnrollments, filteredSubmissions, studentMap, search]);

  const facultyLogRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const instructorNameFilter = filterInstructorId
      ? instructorOptions.find((u) => String(u.id) === String(filterInstructorId))?.name?.toLowerCase()
      : null;

    return (DB.auditLog || [])
      .filter((a) => {
        if (isInstructor && user?.name && a.actorName !== user.name) return false;
        if (instructorNameFilter && (a.actorName || "").toLowerCase() !== instructorNameFilter) {
          return false;
        }
        if ((dateFrom || dateTo) && !inDateRange(a.at, dateFrom, dateTo)) return false;
        if (
          q &&
          !(a.actorName || "").toLowerCase().includes(q) &&
          !(a.action || "").toLowerCase().includes(q) &&
          !(a.target || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((a) => ({
        id: a.id,
        actor: a.actorName || "System",
        action: a.action || "Activity",
        target: a.target || "—",
        at: a.at,
      }));
  }, [DB.auditLog, isInstructor, user?.name, filterInstructorId, instructorOptions, dateFrom, dateTo, search]);

  const adminSummaryRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredSubjects
      .map((subj) => {
        const sid = String(subj.id);
        const { yearLevel, semester } = extractYearAndSemester(subj);
        const assignedList = (DB.subjectAssignments || []).filter(
          (a) => String(a.subjectId) === sid && String(a.schoolYearId) === String(filterSY)
        );
        const facultyNames =
          assignedList.length > 0
            ? Array.from(new Set(assignedList.map((f) => f.facultyName))).join(", ")
            : getAssignedFaculty(subj.id, filterSY)?.name || "Unassigned";

        const manuals = (DB.manuals || []).filter((m) => String(m.subjectId) === sid);
        const publishedCount = manuals.filter((m) => m.published).length;
        const draftCount = manuals.filter((m) => !m.published).length;
        const enrolledCount = filteredEnrollments.filter((e) => String(e.subjectId) === sid).length;
        const submissionCount = filteredSubmissions.filter((sub) => {
          const t = (DB.topics || []).find((tp) => String(tp.id) === String(sub.topicId));
          return String(sub.subjectId || t?.subjectId || "") === sid;
        }).length;

        return {
          id: subj.id,
          code: subj.code,
          title: subj.title || subj.name,
          yearSem: [yearLevel, semester].filter(Boolean).join(" • ") || "—",
          facultyNames,
          hasFaculty: assignedList.length > 0 || Boolean(subj.instructorId),
          publishedCount,
          draftCount,
          enrolledCount,
          submissionCount,
        };
      })
      .filter(
        (r) =>
          !q ||
          (r.code || "").toLowerCase().includes(q) ||
          (r.title || "").toLowerCase().includes(q) ||
          (r.facultyNames || "").toLowerCase().includes(q)
      );
  }, [filteredSubjects, filteredEnrollments, filteredSubmissions, DB.manuals, DB.topics, DB.subjectAssignments, filterSY, search]);

  const totalSubmissions = filteredSubmissions.length;
  const gradedSubmissions = filteredSubmissions.filter((s) => s.status === "graded").length;
  const publishedManualsTotal = useMemo(
    () =>
      (DB.manuals || []).filter(
        (m) => filteredSubjectIds.has(String(m.subjectId)) && m.published
      ).length,
    [DB.manuals, filteredSubjectIds]
  );

  // =========================================================================
  // SUPER ADMIN REPORTS
  // =========================================================================
  const accountInventoryRows = useMemo(() => {
    if (!isSuperAdmin) return [];
    const q = search.trim().toLowerCase();
    const groups = new Map();
    const roleLabelMap = {
      super_admin: "Super Admin",
      admin: "Admin",
      instructor: "Faculty / Instructor",
      student: "Student",
    };

    (DB.users || []).forEach((u) => {
      const role = u.role || "unknown";
      const program = u.programCode || u.program || (role === "instructor" && u.position === "Dean" ? "All Programs" : "—");
      const key = `${role}::${program}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          role: roleLabelMap[role] || role,
          program,
          total: 0,
          active: 0,
          inactive: 0,
          archived: 0,
          tempPwPending: 0,
        });
      }
      const g = groups.get(key);
      g.total += 1;
      const st = String(u.status || "active").toLowerCase();
      if (u.archived || st === "archived") g.archived += 1;
      else if (st === "inactive" || u.active === false) g.inactive += 1;
      else g.active += 1;
      if (u.mustChangePassword || u.forcePasswordChange) g.tempPwPending += 1;
    });

    return Array.from(groups.values())
      .filter(
        (r) =>
          !q ||
          r.role.toLowerCase().includes(q) ||
          String(r.program).toLowerCase().includes(q)
      )
      .sort((a, b) => a.role.localeCompare(b.role) || String(a.program).localeCompare(String(b.program)));
  }, [isSuperAdmin, DB.users, search]);

  const aiTelemetryRows = useMemo(() => {
    if (!isSuperAdmin) return [];
    const q = search.trim().toLowerCase();
    const bySubj = new Map();

    (DB.manuals || []).forEach((m) => {
      const sid = String(m.subjectId || "");
      const subj = (DB.subjects || []).find((s) => String(s.id) === sid);
      const code = m.courseCode || subj?.code || "—";
      const title = subj?.title || subj?.name || m.courseTitle || "Untitled Subject";
      if (filterSubjectId && sid !== String(filterSubjectId)) return;
      if (!bySubj.has(code)) {
        bySubj.set(code, {
          code,
          title,
          totalManuals: 0,
          auditedCount: 0,
          passCount: 0,
          reviseCount: 0,
          rejectCount: 0,
          scoreSum: 0,
          retriesSum: 0,
          publishedCount: 0,
        });
      }
      const row = bySubj.get(code);
      row.totalManuals += 1;
      if (m.published) row.publishedCount += 1;
      const audit = m.aiValidation || m.validation || m.audit || m.validationResult || null;
      if (audit && typeof audit === "object") {
        const score = Number(audit.topicAlignmentScore ?? audit.score);
        if (!Number.isNaN(score) && score > 0) {
          row.auditedCount += 1;
          row.scoreSum += score;
        }
        const v = String(audit.verdict || "").toLowerCase();
        if (v === "pass") row.passCount += 1;
        else if (v === "revise") row.reviseCount += 1;
        else if (v === "reject") row.rejectCount += 1;
        const retries = Number(audit.retriesUsed || audit.retries || 0);
        if (!Number.isNaN(retries)) row.retriesSum += retries;
      }
    });

    return Array.from(bySubj.values())
      .map((r) => ({
        ...r,
        avgScore: r.auditedCount > 0 ? Math.round(r.scoreSum / r.auditedCount) : null,
      }))
      .filter(
        (r) =>
          !q ||
          r.code.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q)
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [isSuperAdmin, DB.manuals, DB.subjects, filterSubjectId, search]);

  const termHistoryRows = useMemo(() => {
    if (!isSuperAdmin) return [];
    const q = search.trim().toLowerCase();
    const years = Array.isArray(DB.schoolYears) && DB.schoolYears.length > 0
      ? DB.schoolYears
      : activeSY
      ? [activeSY]
      : [];

    return years
      .map((sy) => {
        const syId = String(sy.id);
        const subjs = (DB.subjects || []).filter((s) => !s.schoolYearId || String(s.schoolYearId) === syId);
        const totalSections = subjs.reduce((acc, s) => acc + (Array.isArray(s.sections) ? s.sections.length : 0), 0);
        const assignedSections = (DB.subjectAssignments || []).filter((a) => String(a.schoolYearId) === syId && a.facultyId).length;
        const enrolledCount = (DB.enrollments || []).filter((e) => !e.schoolYearId || String(e.schoolYearId) === syId).length;
        const manualsCount = (DB.manuals || []).filter((m) => m.published && (!m.schoolYearId || String(m.schoolYearId) === syId)).length;
        const coverage = totalSections > 0 ? Math.min(100, Math.round((assignedSections / totalSections) * 100)) : 0;
        return {
          id: sy.id,
          name: sy.schoolYearName || sy.name || sy.id,
          semester: sy.activeSemester || sy.semester || (sy.isActive ? activeSemester : "—"),
          isActive: Boolean(sy.isActive || String(sy.id) === String(activeSY?.id)),
          subjectsCount: subjs.length,
          totalSections,
          assignedSections,
          coverage,
          enrolledCount,
          manualsCount,
        };
      })
      .filter((r) => !q || String(r.name).toLowerCase().includes(q) || String(r.semester).toLowerCase().includes(q));
  }, [isSuperAdmin, DB.schoolYears, DB.subjects, DB.subjectAssignments, DB.enrollments, DB.manuals, activeSY, activeSemester, search]);

  // =========================================================================
  // ADMIN REPORTS
  // =========================================================================
  const sectionCoverageRows = useMemo(() => {
    if (!isAdminOrSuper) return [];
    const q = search.trim().toLowerCase();
    return filteredSubjects
      .map((subj) => {
        const sid = String(subj.id);
        const { yearLevel, semester } = extractYearAndSemester(subj);
        const secs = Array.isArray(subj.sections) ? subj.sections : [];
        const assignedList = (DB.subjectAssignments || []).filter(
          (a) => String(a.subjectId) === sid && (!a.schoolYearId || String(a.schoolYearId) === String(filterSY)) && a.facultyId
        );
        const secNames = secs.length > 0
          ? secs.map((sec) => (typeof sec === "string" ? sec : sec?.name || sec?.sectionName || sec?.id || "")).filter(Boolean)
          : assignedList.map((a) => a.section).filter(Boolean);
        const uniqueSecNames = Array.from(new Set(secNames));
        const assignedSet = new Set(assignedList.map((a) => String(a.section || "").toLowerCase()));
        const secAssignedCount = secs.filter((sec) => typeof sec === "object" && Boolean(sec?.facultyId)).length;
        const assignedCount = Math.max(assignedList.length, secAssignedCount);
        const totalSections = Math.max(uniqueSecNames.length, assignedCount);
        const unassignedCount = Math.max(0, totalSections - assignedCount);
        const coverage = totalSections > 0 ? Math.min(100, Math.round((assignedCount / totalSections) * 100)) : 0;
        const facultyNames = assignedList.length > 0
          ? Array.from(new Set(assignedList.map((a) => formatLastFirstMiddle(a.facultyName)))).join("; ")
          : subj.instructorId
          ? formatLastFirstMiddle(getAssignedFaculty(subj.id, filterSY)?.name)
          : "Unassigned";

        return {
          id: subj.id,
          code: subj.code,
          title: subj.title || subj.name,
          yearLevel: yearLevel || "—",
          semester: semester || activeSemester,
          totalSections,
          assignedCount,
          unassignedCount,
          coverage,
          facultyNames,
          assignedSetSize: assignedSet.size,
        };
      })
      .filter(
        (r) =>
          !q ||
          (r.code || "").toLowerCase().includes(q) ||
          (r.title || "").toLowerCase().includes(q) ||
          (r.facultyNames || "").toLowerCase().includes(q)
      );
  }, [isAdminOrSuper, filteredSubjects, DB.subjectAssignments, filterSY, activeSemester, search]);

  const facultyWorkloadRows = useMemo(() => {
    if (!isAdminOrSuper) return [];
    const q = search.trim().toLowerCase();
    const byFaculty = new Map();

    (DB.users || [])
      .filter((u) => u.role === "instructor" && !u.archived)
      .forEach((u) => {
        byFaculty.set(String(u.id), {
          id: u.id,
          rawName: u.name || "",
          name: formatLastFirstMiddle(u),
          employmentType: u.employmentType || u.position || "Faculty",
          department: u.department || u.programCode || "CICT",
          subjectIds: new Set(),
          sectionsCount: 0,
          lecUnits: 0,
          labUnits: 0,
          totalUnits: 0,
          status: u.status || "active",
        });
      });

    (DB.subjectAssignments || [])
      .filter((a) => (!a.schoolYearId || String(a.schoolYearId) === String(filterSY)) && a.facultyId)
      .forEach((a) => {
        const fid = String(a.facultyId);
        if (!byFaculty.has(fid)) {
          byFaculty.set(fid, {
            id: fid,
            rawName: a.facultyName || "Unknown",
            name: formatLastFirstMiddle(a.facultyName || "Unknown"),
            employmentType: "Faculty",
            department: "CICT",
            subjectIds: new Set(),
            sectionsCount: 0,
            lecUnits: 0,
            labUnits: 0,
            totalUnits: 0,
            status: "active",
          });
        }
        const row = byFaculty.get(fid);
        row.sectionsCount += 1;
        const sid = String(a.subjectId);
        if (!row.subjectIds.has(sid)) {
          row.subjectIds.add(sid);
          const subj = (DB.subjects || []).find((s) => String(s.id) === sid);
          if (subj) {
            row.lecUnits += Number(subj.lecUnits || subj.lec || 0);
            row.labUnits += Number(subj.labUnits || subj.lab || 0);
            row.totalUnits += Number(subj.totalUnits || subj.units || Number(subj.lecUnits || 0) + Number(subj.labUnits || 0));
          }
        }
      });

    return Array.from(byFaculty.values())
      .filter((r) => !filterInstructorId || String(r.id) === String(filterInstructorId))
      .map((r) => ({ ...r, subjectsCount: r.subjectIds.size }))
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q) ||
          r.employmentType.toLowerCase().includes(q)
      )
      .sort((a, b) => compareByLastName(a.rawName, b.rawName));
  }, [isAdminOrSuper, DB.users, DB.subjectAssignments, DB.subjects, filterSY, filterInstructorId, search]);

  const syllabusReadinessRows = useMemo(() => {
    if (!isAdminOrSuper) return [];
    const q = search.trim().toLowerCase();
    return filteredSubjects
      .map((subj) => {
        const sid = String(subj.id);
        const manuals = (DB.manuals || []).filter((m) => String(m.subjectId) === sid);
        const published = manuals.filter((m) => m.published).length;
        const draft = manuals.filter((m) => !m.published).length;
        const topics = (DB.topics || []).filter((t) => String(t.subjectId) === sid);
        const hasSyllabus = Boolean(
          subj.syllabusFileName ||
          subj.syllabusUrl ||
          (Array.isArray(subj.syllabusBlocks) && subj.syllabusBlocks.length > 0) ||
          topics.some((t) => t.syllabusFileName || t.referenceFileName)
        );
        const assignedList = (DB.subjectAssignments || []).filter(
          (a) => String(a.subjectId) === sid && (!a.schoolYearId || String(a.schoolYearId) === String(filterSY)) && a.facultyId
        );
        const facultyNames = assignedList.length > 0
          ? Array.from(new Set(assignedList.map((a) => formatLastFirstMiddle(a.facultyName)))).join(", ")
          : "Unassigned";
        const expected = Math.max(topics.length, manuals.length, 1);
        const readinessPct = manuals.length > 0 ? Math.min(100, Math.round((published / expected) * 100)) : 0;

        return {
          id: subj.id,
          code: subj.code,
          title: subj.title || subj.name,
          facultyNames,
          hasSyllabus,
          topicsCount: topics.length,
          published,
          draft,
          readinessPct,
        };
      })
      .filter(
        (r) =>
          !q ||
          (r.code || "").toLowerCase().includes(q) ||
          (r.title || "").toLowerCase().includes(q) ||
          (r.facultyNames || "").toLowerCase().includes(q)
      );
  }, [isAdminOrSuper, filteredSubjects, DB.manuals, DB.topics, DB.subjectAssignments, filterSY, search]);

  // =========================================================================
  // INSTRUCTOR REPORTS
  // =========================================================================
  const submissionStatusRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredSubmissions
      .map((sub) => {
        const stu = studentMap.get(String(sub.studentId));
        const topic = (DB.topics || []).find((t) => String(t.id) === String(sub.topicId));
        const subj = filteredSubjects.find((s) => String(s.id) === String(sub.subjectId || topic?.subjectId));
        const status = sub.status || "submitted";
        const maxPts = Number(sub.maxScore || sub.totalPoints || 100);
        const score = typeof sub.score === "number" ? sub.score : null;
        return {
          id: sub.id,
          studentRaw: stu?.name || sub.studentName || "Unknown",
          studentName: formatLastFirstMiddle(stu || sub.studentName || "Unknown"),
          section: sub.section || stu?.section || "—",
          subjectCode: subj?.code || "—",
          topicTitle: topic?.title || sub.topicTitle || `Activity ${sub.topicId || ""}`,
          phase: sub.phase || "—",
          status,
          scoreText: score !== null ? `${score}/${maxPts}` : "—",
          submittedAt: sub.submittedAt || sub.updatedAt || sub.createdAt,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.studentName.toLowerCase().includes(q) ||
          r.subjectCode.toLowerCase().includes(q) ||
          r.topicTitle.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
      )
      .sort((a, b) => compareByLastName(a.studentRaw, b.studentRaw));
  }, [filteredSubmissions, studentMap, DB.topics, filteredSubjects, search]);

  const learningGainRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map();

    filteredSubmissions.forEach((sub) => {
      if (typeof sub.score !== "number") return;
      const topic = (DB.topics || []).find((t) => String(t.id) === String(sub.topicId));
      const subj = filteredSubjects.find((s) => String(s.id) === String(sub.subjectId || topic?.subjectId));
      if (!subj) return;
      const stu = studentMap.get(String(sub.studentId));
      const section = sub.section || stu?.section || "All";
      const key = `${subj.code}::${section}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          subjectCode: subj.code,
          subjectTitle: subj.title || subj.name,
          section,
          preScores: [],
          postScores: [],
        });
      }
      const maxPts = Number(sub.maxScore || sub.totalPoints || 100);
      const pct = maxPts > 0 ? (sub.score / maxPts) * 100 : 0;
      if (sub.phase === "prelab") groups.get(key).preScores.push(pct);
      if (sub.phase === "postlab") groups.get(key).postScores.push(pct);
    });

    return Array.from(groups.values())
      .map((g) => {
        const preAvg = g.preScores.length > 0 ? Math.round(g.preScores.reduce((a, b) => a + b, 0) / g.preScores.length) : null;
        const postAvg = g.postScores.length > 0 ? Math.round(g.postScores.reduce((a, b) => a + b, 0) / g.postScores.length) : null;
        const gain = preAvg !== null && postAvg !== null ? postAvg - preAvg : null;
        return {
          ...g,
          preCount: g.preScores.length,
          postCount: g.postScores.length,
          preAvg,
          postAvg,
          gain,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.subjectCode.toLowerCase().includes(q) ||
          r.subjectTitle.toLowerCase().includes(q) ||
          r.section.toLowerCase().includes(q)
      )
      .sort((a, b) => a.subjectCode.localeCompare(b.subjectCode) || a.section.localeCompare(b.section));
  }, [filteredSubmissions, DB.topics, filteredSubjects, studentMap, search]);

  const manualCompilationRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (DB.manuals || [])
      .filter((m) => filteredSubjectIds.has(String(m.subjectId)))
      .map((m) => {
        const subj = filteredSubjects.find((s) => String(s.id) === String(m.subjectId));
        const hasKnowledgeCheck = Boolean(
          (Array.isArray(m.knowledgeCheck) && m.knowledgeCheck.length > 0) ||
          (Array.isArray(m.postLab) && m.postLab.length > 0)
        );
        const audit = m.aiValidation || m.validation || m.audit || null;
        const score = audit ? Number(audit.topicAlignmentScore ?? audit.score) : NaN;
        return {
          id: m.id,
          subjectCode: subj?.code || m.courseCode || "—",
          weekLabel: m.weekLabel || (m.weekNumber ? `Week ${m.weekNumber}` : "—"),
          title: m.title || m.labFocus || "Untitled Manual",
          published: Boolean(m.published),
          hasKnowledgeCheck,
          auditScore: !Number.isNaN(score) && score > 0 ? Math.round(score) : null,
          updatedAt: m.updatedAt || m.createdAt,
        };
      })
      .filter(
        (r) =>
          !q ||
          r.subjectCode.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.weekLabel.toLowerCase().includes(q)
      )
      .sort((a, b) => a.subjectCode.localeCompare(b.subjectCode) || a.weekLabel.localeCompare(b.weekLabel));
  }, [DB.manuals, filteredSubjectIds, filteredSubjects, search]);

  const getExportData = () => {
    if (activeTab === "account_inventory") {
      return {
        title: "Account Inventory & Status Report",
        filename: "smartlab-account-inventory",
        headers: ["Role", "Program", "Total", "Active", "Inactive", "Archived", "Temp Password Pending"],
        rows: accountInventoryRows.map((r) => [
          r.role,
          r.program,
          r.total,
          r.active,
          r.inactive,
          r.archived,
          r.tempPwPending,
        ]),
      };
    }
    if (activeTab === "ai_telemetry") {
      return {
        title: "AI Generation & Quality Telemetry Report",
        filename: "smartlab-ai-telemetry",
        headers: ["Code", "Subject", "Total Manuals", "Published", "Audited", "Pass", "Revise", "Reject", "Avg Score", "Retries"],
        rows: aiTelemetryRows.map((r) => [
          r.code,
          r.title,
          r.totalManuals,
          r.publishedCount,
          r.auditedCount,
          r.passCount,
          r.reviseCount,
          r.rejectCount,
          r.avgScore != null ? `${r.avgScore}%` : "N/A",
          r.retriesSum,
        ]),
      };
    }
    if (activeTab === "term_history") {
      return {
        title: "Academic Term History Report",
        filename: "smartlab-term-history",
        headers: ["School Year", "Semester", "Status", "Subjects", "Assigned / Total Sections", "Coverage", "Enrolled", "Published Manuals"],
        rows: termHistoryRows.map((r) => [
          r.name,
          r.semester,
          r.isActive ? "Active" : "Past",
          r.subjectsCount,
          `${r.assignedSections} / ${r.totalSections}`,
          `${r.coverage}%`,
          r.enrolledCount,
          r.manualsCount,
        ]),
      };
    }
    if (activeTab === "section_coverage") {
      return {
        title: "Section Assignment Coverage Report",
        filename: "smartlab-section-coverage",
        headers: ["Code", "Subject", "Year Level", "Semester", "Assigned", "Unassigned", "Total", "Coverage", "Faculty"],
        rows: sectionCoverageRows.map((r) => [
          r.code,
          r.title,
          r.yearLevel,
          r.semester,
          r.assignedCount,
          r.unassignedCount,
          r.totalSections,
          `${r.coverage}%`,
          r.facultyNames,
        ]),
      };
    }
    if (activeTab === "faculty_workload") {
      return {
        title: "Faculty Workload & Load Summary Report",
        filename: "smartlab-faculty-workload",
        headers: ["Faculty Name", "Position / Type", "Department", "Subjects", "Sections", "LEC", "LAB", "Total Units"],
        rows: facultyWorkloadRows.map((r) => [
          r.name,
          r.employmentType,
          r.department,
          r.subjectsCount,
          r.sectionsCount,
          r.lecUnits,
          r.labUnits,
          r.totalUnits,
        ]),
      };
    }
    if (activeTab === "syllabus_readiness") {
      return {
        title: "Syllabus & Manual Readiness Report",
        filename: "smartlab-syllabus-readiness",
        headers: ["Code", "Subject", "Faculty", "Syllabus Uploaded", "Topics", "Published", "Draft", "Readiness"],
        rows: syllabusReadinessRows.map((r) => [
          r.code,
          r.title,
          r.facultyNames,
          r.hasSyllabus ? "Yes" : "No",
          r.topicsCount,
          r.published,
          r.draft,
          `${r.readinessPct}%`,
        ]),
      };
    }
    if (activeTab === "submission_status") {
      return {
        title: "Submission Status Report",
        filename: "smartlab-submission-status",
        headers: ["Student", "Section", "Subject", "Activity / Topic", "Phase", "Status", "Score", "Submitted"],
        rows: submissionStatusRows.map((r) => [
          r.studentName,
          r.section,
          r.subjectCode,
          r.topicTitle,
          r.phase,
          r.status,
          r.scoreText,
          r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "—",
        ]),
      };
    }
    if (activeTab === "learning_gain") {
      return {
        title: "Pre-Lab vs. Post-Lab Learning Gain Report",
        filename: "smartlab-learning-gain",
        headers: ["Subject Code", "Subject Title", "Section", "Pre-Lab Graded", "Avg Pre-Lab", "Post-Lab Graded", "Avg Post-Lab", "Mean Gain"],
        rows: learningGainRows.map((r) => [
          r.subjectCode,
          r.subjectTitle,
          r.section,
          r.preCount,
          r.preAvg != null ? `${r.preAvg}%` : "—",
          r.postCount,
          r.postAvg != null ? `${r.postAvg}%` : "—",
          r.gain != null ? `${r.gain >= 0 ? "+" : ""}${r.gain}%` : "—",
        ]),
      };
    }
    if (activeTab === "manual_compilation") {
      return {
        title: "Weekly Manual Compilation Status Report",
        filename: "smartlab-manual-compilation",
        headers: ["Subject", "Week", "Manual Title", "Status", "Knowledge Check", "Stage 2 Score", "Updated"],
        rows: manualCompilationRows.map((r) => [
          r.subjectCode,
          r.weekLabel,
          r.title,
          r.published ? "Published" : "Draft",
          r.hasKnowledgeCheck ? "Yes" : "Missing",
          r.auditScore != null ? `${r.auditScore}%` : "—",
          r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : "—",
        ]),
      };
    }
    if (activeTab === "completion") {
      return {
        title: "Pre-Lab & Post-Lab Completion Report",
        filename: "smartlab-completion-report",
        headers: [
          "Subject Code",
          "Subject Title",
          "Enrolled",
          "Published Manuals",
          "Pre-Lab Done",
          "In-Lab Done",
          "Post-Lab Done",
          "Pre-Lab Rate (%)",
          "Post-Lab Rate (%)",
        ],
        rows: completionRows.map((r) => [
          r.code,
          r.title,
          r.enrolledCount,
          r.publishedManuals,
          r.prelabDone,
          r.inlabDone,
          r.postlabDone,
          `${r.preRate}%`,
          `${r.postRate}%`,
        ]),
      };
    }
    if (activeTab === "performance") {
      return {
        title: "Student Performance Analytics Report",
        filename: "smartlab-student-performance",
        headers: [
          "Student Name",
          "Section",
          "Subjects",
          "Total Submissions",
          "Graded",
          "Pending Review",
          "Average Score (%)",
        ],
        rows: performanceRows.map((r) => [
          r.name,
          r.section,
          r.subjectsCount,
          r.totalSubmissions,
          r.gradedCount,
          r.pendingCount,
          r.avgPct != null ? `${r.avgPct}%` : "No grades yet",
        ]),
      };
    }
    if (activeTab === "faculty_logs") {
      return {
        title: "Faculty Activity Logs Report",
        filename: "smartlab-faculty-logs",
        headers: ["Actor", "Action", "Target", "Timestamp"],
        rows: facultyLogRows.map((r) => [
          r.actor,
          r.action,
          r.target,
          r.at ? new Date(r.at).toLocaleString() : "—",
        ]),
      };
    }
    return {
      title: "Administrative Academic Summary Report",
      filename: "smartlab-admin-summary",
      headers: [
        "Code",
        "Subject Title",
        "Year / Semester",
        "Assigned Faculty",
        "Published Manuals",
        "Draft Manuals",
        "Enrolled Students",
        "Submissions",
      ],
      rows: adminSummaryRows.map((r) => [
        r.code,
        r.title,
        r.yearSem,
        r.facultyNames,
        r.publishedCount,
        r.draftCount,
        r.enrolledCount,
        r.submissionCount,
      ]),
    };
  };

  const handleExportCsv = () => {
    const { filename, headers, rows } = getExportData();
    downloadCsv(`${filename}.csv`, headers, rows);
  };

  const handleExportPdf = () => {
    const { title, filename, headers, rows } = getExportData();
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(14);
    doc.text(`SMARTLAB — ${title}`, 40, 40);
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(
      `Generated by: ${user?.name || "User"} (${user?.role || ""}) | Term: SY ${activeSY?.schoolYearName || "2026–2027"}, ${activeSemester} | Generated: ${new Date().toLocaleString()}`,
      40,
      58
    );

    autoTable(doc, {
      startY: 74,
      head: [headers],
      body: rows.length > 0 ? rows : [["No matching records found for selected filters."]],
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [30, 58, 138] },
    });

    doc.save(`${filename}.pdf`);
  };

  const resetFilters = () => {
    setFilterSubjectId("");
    setFilterInstructorId("");
    setFilterSection("");
    setDateFrom("");
    setDateTo("");
    setSearch("");
  };

  const fallbackHome = ROLE_HOME[user?.role] || ROUTES.LOGIN;

  return (
    <div className="layout">
      <Sidebar items={defaultSidebar} active="reports" onNav={handleNav} />
      <main className="main fade-in">
        <BackButton
          label="Back to Dashboard"
          fallback={fallbackHome}
          onBack={() => handleNav("dashboard")}
        />

        <div className="fac jb mb20" style={{ flexWrap: "wrap", gap: 16 }}>
          <div className="ph" style={{ margin: 0 }}>
            <h1>Academic &amp; Administrative Reports</h1>
            <p>
              Real-time analytics for Pre-Lab/Post-Lab completion, student performance, faculty activity logs, and curriculum readiness.
            </p>
          </div>
          <div className="fac gap7" style={{ flexWrap: "wrap" }}>
            <SchoolYearFilter />
            <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
              <AppIcon name="download" size={15} /> Export CSV
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPdf}>
              <AppIcon name="fileText" size={15} /> Export PDF
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="stat-grid mb20">
          <div className="stat-card">
            <div className="stat-icon si-blue">
              <AppIcon name="book" size={22} />
            </div>
            <div>
              <div className="sv">{filteredSubjects.length}</div>
              <div className="sl">Scoped Subjects</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-green">
              <AppIcon name="checkCircle" size={22} />
            </div>
            <div>
              <div className="sv">{publishedManualsTotal}</div>
              <div className="sl">Published Manuals</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-amber">
              <AppIcon name="clipboard" size={22} />
            </div>
            <div>
              <div className="sv">{totalSubmissions}</div>
              <div className="sl">Filtered Submissions</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon si-sky">
              <AppIcon name="award" size={22} />
            </div>
            <div>
              <div className="sv">{gradedSubmissions}</div>
              <div className="sl">Graded Activities</div>
            </div>
          </div>
        </div>

        {/* Filters Card */}
        <div className="card mb20">
          <div className="card-h">
            <h3>
              <AppIcon name="filter" size={16} /> Report Filters
            </h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={resetFilters}>
              <AppIcon name="refresh" size={13} /> Reset
            </button>
          </div>
          <div className="card-b">
            <div className="g3">
              <div className="fg">
                <label className="fl">Subject</label>
                <select className="fc" value={filterSubjectId} onChange={(e) => setFilterSubjectId(e.target.value)}>
                  <option value="">All Subjects</option>
                  {accessibleSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.title || s.name}
                    </option>
                  ))}
                </select>
              </div>

              {isAdminOrSuper && (
                <div className="fg">
                  <label className="fl">Instructor</label>
                  <select
                    className="fc"
                    value={filterInstructorId}
                    onChange={(e) => setFilterInstructorId(e.target.value)}
                  >
                    <option value="">All Instructors</option>
                    {instructorOptions.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {inst.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="fg">
                <label className="fl">Section</label>
                <select className="fc" value={filterSection} onChange={(e) => setFilterSection(e.target.value)}>
                  <option value="">All Sections</option>
                  {sectionOptions.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              <div className="fg">
                <label className="fl">Date From</label>
                <input type="date" className="fc" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>

              <div className="fg">
                <label className="fl">Date To</label>
                <input type="date" className="fc" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>

              <div className="fg">
                <label className="fl">Search</label>
                <input
                  type="text"
                  className="fc"
                  placeholder="Search code, student, actor..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Report Tabs */}
        <div className="fac gap7 mb16" style={{ flexWrap: "wrap" }}>
          {isSuperAdmin && (
            <>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === "account_inventory" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setActiveTab("account_inventory")}
              >
                <AppIcon name="users" size={15} /> Account Inventory
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === "ai_telemetry" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setActiveTab("ai_telemetry")}
              >
                <AppIcon name="sparkles" size={15} /> AI Quality Telemetry
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === "term_history" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setActiveTab("term_history")}
              >
                <AppIcon name="calendar" size={15} /> Term History
              </button>
            </>
          )}
          {isAdminOrSuper && (
            <>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === "section_coverage" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setActiveTab("section_coverage")}
              >
                <AppIcon name="listChecks" size={15} /> Section Coverage
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === "faculty_workload" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setActiveTab("faculty_workload")}
              >
                <AppIcon name="instructors" size={15} /> Faculty Workload
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === "syllabus_readiness" ? "btn-primary" : "btn-outline"}`}
                onClick={() => setActiveTab("syllabus_readiness")}
              >
                <AppIcon name="book" size={15} /> Syllabus Readiness
              </button>
            </>
          )}
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "completion" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("completion")}
          >
            <AppIcon name="listChecks" size={15} /> Pre/Post Completion
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "performance" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("performance")}
          >
            <AppIcon name="barChart" size={15} /> Student Performance
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "submission_status" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("submission_status")}
          >
            <AppIcon name="clipboard" size={15} /> Submission Status
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "learning_gain" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("learning_gain")}
          >
            <AppIcon name="award" size={15} /> Learning Gain
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "manual_compilation" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("manual_compilation")}
          >
            <AppIcon name="fileText" size={15} /> Manual Compilation
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === "faculty_logs" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setActiveTab("faculty_logs")}
          >
            <AppIcon name="history" size={15} /> Activity Logs
          </button>
          {isAdminOrSuper && (
            <button
              type="button"
              className={`btn btn-sm ${activeTab === "administrative" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setActiveTab("administrative")}
            >
              <AppIcon name="shield" size={15} /> Administrative Summary
            </button>
          )}
        </div>

        {/* Active Report Table */}
        <div className="card">
          <div className="card-b" style={{ padding: 0 }}>
            {activeTab === "account_inventory" && isSuperAdmin && (
              accountInventoryRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="users" size={36} /></div>
                  <h3>No account records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Role</th>
                        <th>Program Scope</th>
                        <th>Total</th>
                        <th>Active</th>
                        <th>Inactive</th>
                        <th>Archived</th>
                        <th>Temp Password Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accountInventoryRows.map((r) => (
                        <tr key={r.key}>
                          <td className="fw7">{r.role}</td>
                          <td><span className="badge b-blue">{r.program}</span></td>
                          <td className="fw7">{r.total}</td>
                          <td><span className="badge b-green">{r.active} Active</span></td>
                          <td><span className="badge b-amber">{r.inactive} Inactive</span></td>
                          <td><span className="badge b-red">{r.archived} Archived</span></td>
                          <td>{r.tempPwPending > 0 ? <span className="badge b-amber">{r.tempPwPending} Pending</span> : "0"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "ai_telemetry" && isSuperAdmin && (
              aiTelemetryRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="sparkles" size={36} /></div>
                  <h3>No generated manual telemetry records found</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Manuals</th>
                        <th>Published</th>
                        <th>Audited</th>
                        <th>Pass / Revise / Reject</th>
                        <th>Avg Alignment</th>
                        <th>Retries</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aiTelemetryRows.map((r) => (
                        <tr key={r.code}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td>{r.totalManuals}</td>
                          <td><span className="badge b-green">{r.publishedCount}</span></td>
                          <td>{r.auditedCount}</td>
                          <td className="txs">
                            <span className="badge b-green">{r.passCount} Pass</span>{" "}
                            <span className="badge b-amber">{r.reviseCount} Rev</span>{" "}
                            <span className="badge b-red">{r.rejectCount} Rej</span>
                          </td>
                          <td>
                            {r.avgScore != null ? (
                              <span className={`badge ${r.avgScore >= 88 ? "b-green" : r.avgScore >= 65 ? "b-amber" : "b-red"}`}>
                                {r.avgScore}%
                              </span>
                            ) : (
                              <span className="txs tm">Not logged</span>
                            )}
                          </td>
                          <td>{r.retriesSum}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "term_history" && isSuperAdmin && (
              termHistoryRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="calendar" size={36} /></div>
                  <h3>No academic terms found</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>School Year</th>
                        <th>Semester</th>
                        <th>Status</th>
                        <th>Subjects</th>
                        <th>Assigned / Sections</th>
                        <th>Coverage</th>
                        <th>Enrolled</th>
                        <th>Published Manuals</th>
                      </tr>
                    </thead>
                    <tbody>
                      {termHistoryRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.name}</td>
                          <td>{r.semester}</td>
                          <td>
                            <span className={`badge ${r.isActive ? "b-green" : "b-gray"}`}>
                              {r.isActive ? "Active" : "Past"}
                            </span>
                          </td>
                          <td>{r.subjectsCount}</td>
                          <td>{r.assignedSections} / {r.totalSections}</td>
                          <td>
                            <span className={`badge ${r.coverage >= 80 ? "b-green" : r.coverage >= 40 ? "b-amber" : "b-red"}`}>
                              {r.coverage}%
                            </span>
                          </td>
                          <td>{r.enrolledCount}</td>
                          <td>{r.manualsCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "section_coverage" && isAdminOrSuper && (
              sectionCoverageRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="listChecks" size={36} /></div>
                  <h3>No section coverage records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Year Level</th>
                        <th>Assigned</th>
                        <th>Unassigned</th>
                        <th>Coverage</th>
                        <th>Assigned Faculty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sectionCoverageRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td className="txs">{r.yearLevel}</td>
                          <td><span className="badge b-green">{r.assignedCount}</span></td>
                          <td>{r.unassignedCount > 0 ? <span className="badge b-amber">{r.unassignedCount}</span> : "0"}</td>
                          <td>
                            <span className={`badge ${r.coverage >= 100 ? "b-green" : r.coverage > 0 ? "b-amber" : "b-red"}`}>
                              {r.coverage}%
                            </span>
                          </td>
                          <td className="txs">{r.facultyNames}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "faculty_workload" && isAdminOrSuper && (
              facultyWorkloadRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="instructors" size={36} /></div>
                  <h3>No faculty workload records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Faculty Name</th>
                        <th>Position / Type</th>
                        <th>Department</th>
                        <th>Subjects</th>
                        <th>Sections</th>
                        <th>LEC</th>
                        <th>LAB</th>
                        <th>Total Units</th>
                      </tr>
                    </thead>
                    <tbody>
                      {facultyWorkloadRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.name}</td>
                          <td><span className="badge b-blue">{r.employmentType}</span></td>
                          <td className="txs">{r.department}</td>
                          <td>{r.subjectsCount}</td>
                          <td>{r.sectionsCount}</td>
                          <td>{r.lecUnits}</td>
                          <td>{r.labUnits}</td>
                          <td className="fw7">{r.totalUnits}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "syllabus_readiness" && isAdminOrSuper && (
              syllabusReadinessRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="book" size={36} /></div>
                  <h3>No syllabus readiness records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Assigned Faculty</th>
                        <th>Syllabus</th>
                        <th>Topics</th>
                        <th>Published / Draft</th>
                        <th>Readiness</th>
                      </tr>
                    </thead>
                    <tbody>
                      {syllabusReadinessRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td className="txs">{r.facultyNames}</td>
                          <td>
                            <span className={`badge ${r.hasSyllabus ? "b-green" : "b-amber"}`}>
                              {r.hasSyllabus ? "Uploaded" : "Missing"}
                            </span>
                          </td>
                          <td>{r.topicsCount}</td>
                          <td>
                            <span className="badge b-green">{r.published} Pub</span>{" "}
                            {r.draft > 0 && <span className="badge b-amber">{r.draft} Draft</span>}
                          </td>
                          <td>
                            <span className={`badge ${r.readinessPct >= 80 ? "b-green" : r.readinessPct > 0 ? "b-amber" : "b-red"}`}>
                              {r.readinessPct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "submission_status" && (
              submissionStatusRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="clipboard" size={36} /></div>
                  <h3>No submission status records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Section</th>
                        <th>Subject</th>
                        <th>Activity / Topic</th>
                        <th>Phase</th>
                        <th>Status</th>
                        <th>Score</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissionStatusRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.studentName}</td>
                          <td>{r.section}</td>
                          <td><span className="badge b-blue">{r.subjectCode}</span></td>
                          <td>{r.topicTitle}</td>
                          <td className="txs">{r.phase}</td>
                          <td>
                            <span
                              className={`badge ${
                                r.status === "graded"
                                  ? "b-green"
                                  : r.status === "returned" || r.status === "missing"
                                  ? "b-red"
                                  : "b-amber"
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="fw7">{r.scoreText}</td>
                          <td className="txs tm">{r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "learning_gain" && (
              learningGainRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="award" size={36} /></div>
                  <h3>No graded Pre-Lab/Post-Lab pairs available yet</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Section</th>
                        <th>Pre-Lab Graded</th>
                        <th>Avg Pre-Lab</th>
                        <th>Post-Lab Graded</th>
                        <th>Avg Post-Lab</th>
                        <th>Mean Gain (Post − Pre)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {learningGainRows.map((r) => (
                        <tr key={r.key}>
                          <td className="fw7">{r.subjectCode} — {r.subjectTitle}</td>
                          <td>{r.section}</td>
                          <td>{r.preCount}</td>
                          <td>{r.preAvg != null ? `${r.preAvg}%` : "—"}</td>
                          <td>{r.postCount}</td>
                          <td>{r.postAvg != null ? `${r.postAvg}%` : "—"}</td>
                          <td>
                            {r.gain != null ? (
                              <span className={`badge ${r.gain > 0 ? "b-green" : r.gain === 0 ? "b-amber" : "b-red"}`}>
                                {r.gain >= 0 ? "+" : ""}{r.gain}%
                              </span>
                            ) : (
                              <span className="txs tm">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "manual_compilation" && (
              manualCompilationRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="fileText" size={36} /></div>
                  <h3>No weekly manuals match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Week</th>
                        <th>Manual Title</th>
                        <th>Status</th>
                        <th>Knowledge Check</th>
                        <th>Stage 2 Score</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {manualCompilationRows.map((r) => (
                        <tr key={r.id}>
                          <td><span className="badge b-blue">{r.subjectCode}</span></td>
                          <td className="fw7">{r.weekLabel}</td>
                          <td>{r.title}</td>
                          <td>
                            <span className={`badge ${r.published ? "b-green" : "b-amber"}`}>
                              {r.published ? "Published" : "Draft"}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${r.hasKnowledgeCheck ? "b-green" : "b-red"}`}>
                              {r.hasKnowledgeCheck ? "Included" : "Missing"}
                            </span>
                          </td>
                          <td>
                            {r.auditScore != null ? (
                              <span className={`badge ${r.auditScore >= 88 ? "b-green" : r.auditScore >= 65 ? "b-amber" : "b-red"}`}>
                                {r.auditScore}%
                              </span>
                            ) : (
                              <span className="txs tm">—</span>
                            )}
                          </td>
                          <td className="txs tm">{r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "completion" && (
              completionRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="barChart" size={36} /></div>
                  <h3>No completion records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Enrolled</th>
                        <th>Published Manuals</th>
                        <th>Pre-Lab</th>
                        <th>In-Lab</th>
                        <th>Post-Lab</th>
                        <th>Completion Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completionRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td>{r.enrolledCount}</td>
                          <td>{r.publishedManuals}</td>
                          <td>{r.prelabDone} ({r.preRate}%)</td>
                          <td>{r.inlabDone}</td>
                          <td>{r.postlabDone} ({r.postRate}%)</td>
                          <td>
                            <span
                              className={`badge ${
                                r.overallRate >= 80
                                  ? "b-green"
                                  : r.overallRate >= 40
                                  ? "b-amber"
                                  : "b-red"
                              }`}
                            >
                              {r.overallRate}% Overall
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "performance" && (
              performanceRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="users" size={36} /></div>
                  <h3>No student performance records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Section</th>
                        <th>Enrolled Subjects</th>
                        <th>Total Submissions</th>
                        <th>Graded</th>
                        <th>Pending</th>
                        <th>Average Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performanceRows.map((r) => (
                        <tr key={r.studentId}>
                          <td className="fw7">{r.name}</td>
                          <td>{r.section}</td>
                          <td>{r.subjectsCount}</td>
                          <td>{r.totalSubmissions}</td>
                          <td>{r.gradedCount}</td>
                          <td>
                            {r.pendingCount > 0 ? (
                              <span className="badge b-amber">{r.pendingCount} Pending</span>
                            ) : (
                              <span className="badge b-green">0 Pending</span>
                            )}
                          </td>
                          <td>
                            {r.avgPct == null ? (
                              <span className="badge b-amber">Awaiting Grading</span>
                            ) : (
                              <span
                                className={`badge ${
                                  r.avgPct >= 75 ? "b-green" : r.avgPct >= 60 ? "b-amber" : "b-red"
                                }`}
                              >
                                {r.avgPct}%
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "faculty_logs" && (
              facultyLogRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="history" size={36} /></div>
                  <h3>No activity logs match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Actor</th>
                        <th>Action</th>
                        <th>Target</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {facultyLogRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.actor}</td>
                          <td>
                            <span
                              className={`badge ${
                                r.action.toLowerCase().includes("fail") ||
                                r.action.toLowerCase().includes("reject") ||
                                r.action.toLowerCase().includes("error")
                                  ? "b-red"
                                  : r.action.toLowerCase().includes("publish") ||
                                    r.action.toLowerCase().includes("approv")
                                  ? "b-green"
                                  : "b-amber"
                              }`}
                            >
                              {r.action}
                            </span>
                          </td>
                          <td className="ts tl">{r.target}</td>
                          <td className="txs tm">{r.at ? new Date(r.at).toLocaleString() : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {activeTab === "administrative" && isAdminOrSuper && (
              adminSummaryRows.length === 0 ? (
                <div className="empty">
                  <div className="ei"><AppIcon name="shield" size={36} /></div>
                  <h3>No administrative records match your filters</h3>
                </div>
              ) : (
                <div className="tbl-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Subject</th>
                        <th>Year / Sem</th>
                        <th>Assigned Faculty</th>
                        <th>Published / Draft Manuals</th>
                        <th>Enrolled</th>
                        <th>Submissions</th>
                        <th>Readiness</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminSummaryRows.map((r) => (
                        <tr key={r.id}>
                          <td className="fw7">{r.code}</td>
                          <td>{r.title}</td>
                          <td className="txs">{r.yearSem}</td>
                          <td>{r.facultyNames}</td>
                          <td>
                            <span className="badge b-green">{r.publishedCount} Published</span>{" "}
                            {r.draftCount > 0 && (
                              <span className="badge b-amber">{r.draftCount} Draft</span>
                            )}
                          </td>
                          <td>{r.enrolledCount}</td>
                          <td>{r.submissionCount}</td>
                          <td>
                            {r.hasFaculty && r.publishedCount > 0 ? (
                              <span className="badge b-green">Ready</span>
                            ) : r.hasFaculty || r.draftCount > 0 ? (
                              <span className="badge b-amber">In Progress</span>
                            ) : (
                              <span className="badge b-red">Needs Setup</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
