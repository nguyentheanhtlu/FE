"use client";

import { AttendancePresenceDonutChart } from "@/components/Charts/attendance-dashboard/presence-donut-chart";
import { AttendanceRateRadialChart } from "@/components/Charts/attendance-dashboard/rate-radial-chart";
import { AttendanceScaleColumnChart } from "@/components/Charts/attendance-dashboard/scale-column-chart";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useState } from "react";

function filenameFromContentDisposition(header: string | null): string | null {
  if (!header) {
    return null;
  }
  const star = /filename\*=UTF-8''([^;\n]+)/i.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^["']|["']$/g, ""));
    } catch {
      return star[1].trim();
    }
  }
  const quoted = /filename="([^"]+)"/i.exec(header);
  if (quoted?.[1]) {
    return quoted[1];
  }
  const plain = /filename=([^;\n]+)/i.exec(header);
  if (plain?.[1]) {
    return plain[1].trim().replace(/^["']|["']$/g, "");
  }
  return null;
}

function unwrapPayload(payload: unknown): Record<string, unknown> | null {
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

function extractListRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => x !== null && typeof x === "object");
  }
  if (!payload || typeof payload !== "object") {
    return [];
  }
  const o = payload as Record<string, unknown>;
  const inner = o.data ?? o.content ?? o.result ?? o.items;
  if (Array.isArray(inner)) {
    return inner.filter((x): x is Record<string, unknown> => x !== null && typeof x === "object");
  }
  return [];
}

function pickTeacherNameFromRow(row: Record<string, unknown>): string | null {
  const direct =
    row.teacherName ??
    row.teacher_name ??
    row.lecturerName ??
    row.instructorName;
  if (typeof direct === "string" && direct.trim()) {
    return direct.trim();
  }
  const teacher = row.teacher;
  if (teacher && typeof teacher === "object") {
    const t = teacher as Record<string, unknown>;
    const n = t.fullName ?? t.name ?? t.email;
    if (typeof n === "string" && n.trim()) {
      return n.trim();
    }
  }
  return null;
}

function pickTeacherFromStats(stats: Record<string, unknown>): string | null {
  return pickTeacherNameFromRow(stats);
}

async function fetchAdminGet(endpoint: string): Promise<unknown> {
  const response = await fetch("/api/admin-proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint,
      method: "GET",
      payload: {},
    }),
  });

  const result = (await response.json()) as { body?: string; error?: string };

  if (!response.ok) {
    throw new Error(result.error || result.body || `HTTP ${response.status}`);
  }

  if (!result.body) {
    return null;
  }

  try {
    return JSON.parse(result.body) as unknown;
  } catch {
    return result.body;
  }
}

async function fetchAdminGetSilent(endpoint: string): Promise<unknown | null> {
  try {
    return await fetchAdminGet(endpoint);
  } catch {
    return null;
  }
}

async function resolveTeacherName(classId: string, stats: Record<string, unknown> | null): Promise<string> {
  const fromStats = stats ? pickTeacherFromStats(stats) : null;
  if (fromStats) {
    return fromStats;
  }

  const single = unwrapPayload(await fetchAdminGetSilent(`admin/classes/${encodeURIComponent(classId)}`));
  if (single) {
    const n = pickTeacherNameFromRow(single);
    if (n) {
      return n;
    }
  }

  const listPayload = await fetchAdminGetSilent("admin/classes?page=0&size=500");
  const rows = extractListRows(listPayload);
  const idNorm = classId.trim();
  const row = rows.find((r) => {
    const rid = r.id ?? r.classId;
    return rid !== undefined && rid !== null && String(rid) === idNorm;
  });
  if (row) {
    const n = pickTeacherNameFromRow(row);
    if (n) {
      return n;
    }
  }

  return "—";
}

function pickNum(obj: Record<string, unknown>, keys: string[]): number {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "number" && !Number.isNaN(v)) {
      return v;
    }
  }
  return 0;
}

function normalizeRate(value: unknown): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return 0;
  }
  if (value >= 0 && value <= 1) {
    return Math.round(value * 1000) / 10;
  }
  return Math.min(100, Math.max(0, Math.round(value * 10) / 10));
}

export function ClassAttendancePanel() {
  const [classId, setClassId] = useState("1");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<Record<string, unknown> | null>(null);
  const [teacherName, setTeacherName] = useState<string>("");
  const [exporting, setExporting] = useState(false);
  const [exportErr, setExportErr] = useState("");

  const load = useCallback(async () => {
    const id = classId.trim() || "1";
    setLoading(true);
    setError("");
    try {
      const raw = await fetchAdminGet(`admin/reports/class/${encodeURIComponent(id)}/stats`);
      const obj = unwrapPayload(raw);
      setStats(obj);

      const tn = await resolveTeacherName(id, obj);
      setTeacherName(tn);
    } catch (e) {
      setStats(null);
      setTeacherName("");
      setError(e instanceof Error ? e.message : "Không tải được thống kê lớp.");
    } finally {
      setLoading(false);
    }
  }, [classId]);

  const handleExport = useCallback(async () => {
    const id = classId.trim() || "1";
    setExportErr("");
    setExporting(true);
    try {
      const res = await fetch(`/api/admin-reports/class/${encodeURIComponent(id)}/export`);
      const ct = res.headers.get("content-type") || "";
      if (!res.ok) {
        if (ct.includes("application/json")) {
          const j = (await res.json()) as { error?: string };
          throw new Error(j.error || `Lỗi ${res.status}`);
        }
        const t = await res.text();
        throw new Error(t.slice(0, 240) || `Lỗi ${res.status}`);
      }
      const blob = await res.blob();
      const filename =
        filenameFromContentDisposition(res.headers.get("content-disposition")) ||
        `thong-ke-lop-${id}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setExportErr(e instanceof Error ? e.message : "Xuất file thất bại.");
    } finally {
      setExporting(false);
    }
  }, [classId]);

  useEffect(() => {
    void load();
  }, []);

  const safeId = classId.trim() || "1";

  const totalStudents = stats
    ? pickNum(stats, ["totalStudents", "studentCount", "totalStudent"])
    : 0;
  const totalSessions = stats ? pickNum(stats, ["totalSessions", "sessionCount"]) : 0;
  const totalAttendances = stats
    ? pickNum(stats, ["totalAttendances", "presentCount", "attendanceCount"])
    : 0;
  const totalAbsent = stats ? pickNum(stats, ["totalAbsent", "absentCount"]) : 0;
  const rate = stats ? normalizeRate(stats.attendanceRate) : 0;

  const inputClass =
    "w-28 rounded-lg border border-stroke bg-transparent px-3 py-2 text-sm outline-none focus:border-primary dark:border-dark-3 dark:text-white";

  return (
    <div
      className={cn(
        "col-span-12 rounded-[10px] border border-stroke border-dashed border-primary/25 bg-white p-6 shadow-1 dark:border-dark-3 dark:bg-gray-dark sm:p-7.5",
      )}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            Thống kê điểm danh theo lớp
          </h2>
          {!loading && stats ? (
            <p className="mt-2 text-sm text-dark dark:text-white">
              <span className="text-dark-6">Giảng viên phụ trách:</span>{" "}
              <span className="font-semibold">{teacherName || "—"}</span>
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="class-stats-id" className="text-sm font-medium text-dark dark:text-white">
            Mã lớp
          </label>
          <input
            id="class-stats-id"
            type="text"
            inputMode="numeric"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            Xem
          </button>
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting}
            className="rounded-lg border border-stroke bg-transparent px-4 py-2 text-sm font-medium text-dark hover:bg-gray-2 disabled:opacity-60 dark:border-dark-3 dark:text-white dark:hover:bg-dark-2"
          >
            {exporting ? "Đang xuất…" : "Xuất thống kê"}
          </button>
        </div>
      </div>

      {exportErr ? (
        <p className="mb-3 text-sm text-red" role="alert">
          {exportErr}
        </p>
      ) : null}

      {error ? (
        <p className="mb-4 text-sm text-red">{error}</p>
      ) : null}

      {loading ? (
        <p className="text-sm text-dark-6">Đang tải thống kê lớp {safeId}…</p>
      ) : stats ? (
        <>
          <dl className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-stroke bg-[#F7F9FC] px-4 py-3 dark:border-dark-3 dark:bg-dark-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-dark-6">
                Sinh viên trong lớp
              </dt>
              <dd className="mt-1 text-2xl font-bold text-dark dark:text-white">{totalStudents}</dd>
            </div>
            <div className="rounded-lg border border-stroke bg-[#F7F9FC] px-4 py-3 dark:border-dark-3 dark:bg-dark-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-dark-6">
                Buổi điểm danh (lớp)
              </dt>
              <dd className="mt-1 text-2xl font-bold text-dark dark:text-white">{totalSessions}</dd>
            </div>
            <div className="rounded-lg border border-stroke bg-[#F7F9FC] px-4 py-3 dark:border-dark-3 dark:bg-dark-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-dark-6">
                Lượt có mặt (ghi nhận)
              </dt>
              <dd className="mt-1 text-2xl font-bold text-green">{totalAttendances}</dd>
            </div>
            <div className="rounded-lg border border-stroke bg-[#F7F9FC] px-4 py-3 dark:border-dark-3 dark:bg-dark-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-dark-6">
                Lượt vắng (ghi nhận)
              </dt>
              <dd className="mt-1 text-2xl font-bold text-red">{totalAbsent}</dd>
            </div>
          </dl>

          <div className="grid grid-cols-12 gap-4 md:gap-6">
            <div className="col-span-12 xl:col-span-7">
              <h3 className="mb-2 text-sm font-semibold text-dark dark:text-white">
                Chỉ số lớp {safeId}
              </h3>
              <AttendanceScaleColumnChart
                categories={[
                  "Sinh viên",
                  "Buổi DD",
                  "Lượt có mặt",
                  "Lượt vắng",
                ]}
                values={[totalStudents, totalSessions, totalAttendances, totalAbsent]}
              />
            </div>

            <div className="col-span-12 grid grid-rows-[auto_1fr] gap-4 xl:col-span-5">
              <div>
                <h3 className="mb-1 text-sm font-semibold text-dark dark:text-white">
                  Có mặt / vắng (lớp)
                </h3>
                <p className="text-xs text-dark-6">Theo lượt ghi nhận trong lớp.</p>
              </div>
              <div className="grid place-items-center py-2">
                <AttendancePresenceDonutChart present={totalAttendances} absent={totalAbsent} />
              </div>
            </div>

            <div className="col-span-12 xl:col-span-7">
              <h3 className="mb-2 text-sm font-semibold text-dark dark:text-white">
                Tỷ lệ điểm danh (lớp)
              </h3>
              <AttendanceRateRadialChart percent={rate} />
            </div>

            <div className="col-span-12 flex items-center rounded-lg border border-stroke bg-[#F7F9FC] px-4 py-4 dark:border-dark-3 dark:bg-dark-2 xl:col-span-5">
              <p className="text-sm leading-relaxed text-dark-6">
                <strong className="text-dark dark:text-white">Lưu ý:</strong> &quot;Lượt vắng&quot; là số lần
                ghi nhận vắng (có thể &gt; số sinh viên nếu nhiều buổi). Tỷ lệ điểm danh do backend trả về cho
                lớp {safeId}.
              </p>
            </div>
          </div>
        </>
      ) : (
        !error && <p className="text-sm text-dark-6">Không có dữ liệu cho lớp {safeId}.</p>
      )}
    </div>
  );
}
