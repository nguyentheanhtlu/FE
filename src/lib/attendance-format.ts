import { formatStatLabel } from "@/utils/stat-label";

/** Known keys from admin reports API (system + class stats). */
export const KPI_LABEL_VI: Record<string, string> = {
  totalStudents: "Tổng sinh viên",
  totalTeachers: "Tổng giảng viên",
  totalClasses: "Tổng lớp học",
  totalSessions: "Tổng buổi điểm danh",
  attendanceRate: "Tỷ lệ điểm danh",
  totalAttendances: "Lượt có mặt",
  totalAbsent: "Lượt vắng",
  students: "Tổng sinh viên",
  teachers: "Tổng giảng viên",
  classes: "Tổng lớp học",
  sessions: "Tổng buổi điểm danh",
};

/** Thứ tự hiển thị trên dashboard tổng quan (system-stats). */
export const KPI_DISPLAY_ORDER = [
  "totalStudents",
  "totalTeachers",
  "totalClasses",
  "totalSessions",
  "attendanceRate",
  "totalAttendances",
  "totalAbsent",
] as const;

export function formatKpiValue(key: string, value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }
  if (typeof value === "boolean") {
    return value ? "Có" : "Không";
  }
  if (typeof value === "number") {
    if (
      key === "totalStudents" ||
      key === "totalTeachers" ||
      key === "totalClasses" ||
      key === "totalSessions"
    ) {
      return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
    }
    if (key === "attendanceRate") {
      if (value >= 0 && value <= 1) {
        return `${(value * 100).toFixed(1)}%`;
      }
      return `${Number(value.toFixed(2))}%`;
    }
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
  }
  return String(value);
}

export function labelForStatKey(key: string): string {
  return KPI_LABEL_VI[key] ?? formatStatLabel(key);
}
