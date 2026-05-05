"use client";

import { CrudTableWithModal } from "@/components/Admin/crud-table-with-modal";
import { useMemo, useState } from "react";

const SESSION_BODY_FIELDS = [
  { name: "classId", label: "Class ID", required: true },
  { name: "title", label: "Tiêu đề buổi học", required: true },
  {
    name: "startTime",
    label: "Bắt đầu",
    required: true,
    inputType: "datetime-local" as const,
  },
  {
    name: "endTime",
    label: "Kết thúc",
    required: true,
    inputType: "datetime-local" as const,
  },
  {
    name: "latitude",
    label: "Vĩ độ (latitude)",
    required: true,
    inputType: "number" as const,
    step: "any",
  },
  {
    name: "longitude",
    label: "Kinh độ (longitude)",
    required: true,
    inputType: "number" as const,
    step: "any",
  },
  { name: "radius", label: "Bán kính (m)", required: true, inputType: "number" as const },
] as const;

export function SessionsManagement() {
  const [classId, setClassId] = useState("1");

  const listEndpoint = useMemo(() => {
    const id = classId.trim() || "1";
    return `admin/sessions/class/${encodeURIComponent(id)}`;
  }, [classId]);

  const createInitialValues = useMemo(() => {
    const id = classId.trim() || "1";
    return {
      classId: id,
      latitude: "21.028",
      longitude: "105.834",
      radius: "50",
    };
  }, [classId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="sessions-class-id"
          className="text-sm font-medium text-dark dark:text-white"
        >
          Class ID
        </label>
        <input
          id="sessions-class-id"
          type="text"
          inputMode="numeric"
          value={classId}
          onChange={(e) => setClassId(e.target.value.trim())}
          className="w-32 rounded-lg border border-stroke bg-transparent px-3 py-2 text-sm outline-none focus:border-primary dark:border-dark-3 dark:text-white"
          placeholder="e.g. 1"
        />
      </div>

      <CrudTableWithModal
        title="Session Management"
        listEndpoint={listEndpoint}
        searchKeys={["title"]}
        createInitialValues={createInitialValues}
        createConfig={{
          title: "Thêm buổi học",
          endpoint: "admin/sessions",
          method: "POST",
          submitText: "Tạo",
          fields: [...SESSION_BODY_FIELDS],
        }}
        updateConfig={{
          title: "Sửa buổi học",
          endpoint: "admin/sessions/{id}",
          method: "PUT",
          submitText: "Lưu",
          fields: [
            { name: "id", label: "Session ID", required: true },
            ...SESSION_BODY_FIELDS,
          ],
        }}
        deleteConfig={{
          title: "Delete session",
          endpoint: "admin/sessions/{id}",
          method: "DELETE",
          submitText: "Delete",
          fields: [{ name: "id", label: "Session ID", required: true }],
        }}
      />
    </div>
  );
}
