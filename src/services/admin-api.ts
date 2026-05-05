import { formatKpiValue, labelForStatKey } from "@/lib/attendance-format";

/** Chỉ 3 thẻ tổng quan đầu trang: sinh viên, giảng viên, lớp. */
const DASHBOARD_TOP_KPI_KEYS = [
  "totalStudents",
  "totalTeachers",
  "totalClasses",
] as const;

type ApiEnvelope<T> = {
  data?: T;
  result?: T;
  items?: T;
};

const API_BASE_URL = process.env.API_URL;

/** Đọc cookie admin (chỉ trong Server Component / route); gắn Bearer khi gọi backend. */
async function getAdminRequestHeaders(): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  try {
    const { cookies } = await import("next/headers");
    const store = await cookies();
    const raw = store.get("admin_token")?.value;
    if (raw) {
      const token = /%[0-9A-Fa-f]{2}/.test(raw) ? decodeURIComponent(raw) : raw;
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    /* cookies() không dùng được ngoài request */
  }
  return headers;
}

async function fetchJson(path: string) {
  if (!API_BASE_URL) {
    return null;
  }

  const base = API_BASE_URL.replace(/\/$/, "");
  const rel = path.replace(/^\//, "");

  try {
    const headers = await getAdminRequestHeaders();
    const response = await fetch(`${base}/${rel}`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    return response.json();
  } catch {
    return null;
  }
}

function toArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const envelope = payload as ApiEnvelope<T[]>;
  if (Array.isArray(envelope.data)) {
    return envelope.data;
  }
  const dataObj = envelope.data;
  if (dataObj && typeof dataObj === "object" && "content" in dataObj) {
    const content = (dataObj as { content?: unknown }).content;
    if (Array.isArray(content)) {
      return content as T[];
    }
  }
  if (Array.isArray(envelope.result)) {
    return envelope.result;
  }
  if (Array.isArray(envelope.items)) {
    return envelope.items;
  }
  if (Array.isArray((payload as { content?: T[] }).content)) {
    return (payload as { content: T[] }).content;
  }

  return [];
}

function getTotalElements(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const root = payload as Record<string, unknown>;
  if (typeof root.totalElements === "number") {
    return root.totalElements;
  }
  const data = root.data;
  if (data && typeof data === "object" && "totalElements" in data) {
    const te = (data as { totalElements?: unknown }).totalElements;
    if (typeof te === "number") {
      return te;
    }
  }
  return null;
}

async function getClassCount(): Promise<number> {
  const payload = await fetchJson("admin/classes?page=0&size=1");
  const total = getTotalElements(payload);
  if (total !== null) {
    return total;
  }
  return toArray<Record<string, unknown>>(payload).length;
}

export async function getStudents() {
  const payload = await fetchJson("admin/students");
  return toArray<Record<string, unknown>>(payload);
}

export async function getTeachers() {
  const payload = await fetchJson("admin/teachers");
  return toArray<Record<string, unknown>>(payload);
}

async function getSessionCount(): Promise<number> {
  const classesPayload = await fetchJson("admin/classes?page=0&size=500");
  const classes = toArray<Record<string, unknown>>(classesPayload);
  let total = 0;
  for (const row of classes) {
    const rawId = row.id ?? row.classId;
    if (rawId === undefined || rawId === null) {
      continue;
    }
    const id = String(rawId);
    const sessionsPayload = await fetchJson(`admin/sessions/class/${encodeURIComponent(id)}`);
    total += toArray<Record<string, unknown>>(sessionsPayload).length;
  }
  return total;
}

export async function getAdminStats() {
  const [students, teachers, classCount, sessionCount] = await Promise.all([
    getStudents(),
    getTeachers(),
    getClassCount(),
    getSessionCount(),
  ]);

  return {
    students: students.length,
    teachers: teachers.length,
    classes: classCount,
    sessions: sessionCount,
  };
}

function unwrapReportRoot(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const root = payload as Record<string, unknown>;
  const inner = root.data ?? root.result;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    return inner as Record<string, unknown>;
  }
  return root;
}

export type AttendanceKpi = { key: string; label: string; value: string };

/** Chỉ 3 chỉ số: tổng sinh viên, giảng viên, lớp (system-stats hoặc đếm API). */
export async function getAttendanceKpis(): Promise<AttendanceKpi[]> {
  const raw = await fetchJson("admin/reports/system-stats");
  const obj = unwrapReportRoot(raw);
  if (obj) {
    const merged: Record<string, unknown> = { ...obj };
    if (
      !("totalTeachers" in merged) ||
      merged.totalTeachers === undefined ||
      merged.totalTeachers === null
    ) {
      merged.totalTeachers = (await getTeachers()).length;
    }

    const items: AttendanceKpi[] = [];
    for (const key of DASHBOARD_TOP_KPI_KEYS) {
      let value: unknown = merged[key];
      if (
        (value === undefined || value === null) &&
        key === "totalTeachers"
      ) {
        value = (await getTeachers()).length;
      }
      if (value === undefined || value === null) {
        value = 0;
      }
      items.push({
        key,
        label: labelForStatKey(key),
        value: formatKpiValue(key, value),
      });
    }
    return items;
  }

  const stats = await getAdminStats();
  return [
    {
      key: "totalStudents",
      label: labelForStatKey("totalStudents"),
      value: formatKpiValue("totalStudents", stats.students),
    },
    {
      key: "totalTeachers",
      label: labelForStatKey("totalTeachers"),
      value: formatKpiValue("totalTeachers", stats.teachers),
    },
    {
      key: "totalClasses",
      label: labelForStatKey("totalClasses"),
      value: formatKpiValue("totalClasses", stats.classes),
    },
  ];
}

export type AttendanceChartBundle = {
  scaleCategories: string[];
  scaleValues: number[];
  presentCount: number;
  absentCount: number;
  attendancePercent: number;
};

function normalizeAttendancePercent(value: unknown): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return 0;
  }
  if (value >= 0 && value <= 1) {
    return Math.round(value * 1000) / 10;
  }
  return Math.min(100, Math.max(0, Math.round(value * 10) / 10));
}

/** Dữ liệu thống nhất cho các biểu đồ dashboard (system-stats + cookie admin). */
export async function getAttendanceChartBundle(): Promise<AttendanceChartBundle> {
  const raw = await fetchJson("admin/reports/system-stats");
  const obj = unwrapReportRoot(raw);
  if (obj) {
    const merged: Record<string, unknown> = { ...obj };
    if (
      !("totalTeachers" in merged) ||
      merged.totalTeachers === undefined ||
      merged.totalTeachers === null
    ) {
      merged.totalTeachers = (await getTeachers()).length;
    }
    return {
      scaleCategories: ["Sinh viên", "Giảng viên", "Lớp học", "Buổi điểm danh"],
      scaleValues: [
        Number(merged.totalStudents ?? 0),
        Number(merged.totalTeachers ?? 0),
        Number(merged.totalClasses ?? 0),
        Number(merged.totalSessions ?? 0),
      ],
      presentCount: Number(merged.totalAttendances ?? 0),
      absentCount: Number(merged.totalAbsent ?? 0),
      attendancePercent: normalizeAttendancePercent(merged.attendanceRate),
    };
  }

  const stats = await getAdminStats();
  const teachers = await getTeachers();
  return {
    scaleCategories: ["Sinh viên", "Giảng viên", "Lớp học", "Buổi điểm danh"],
    scaleValues: [stats.students, teachers.length, stats.classes, stats.sessions],
    presentCount: 0,
    absentCount: 0,
    attendancePercent: 0,
  };
}

