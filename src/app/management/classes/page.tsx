import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { CrudTableWithModal } from "@/components/Admin/crud-table-with-modal";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Classes",
};

export default function ClassesPage() {
  return (
    <>
      <Breadcrumb pageName="Classes" />
      <CrudTableWithModal
        title="Class Management"
        listEndpoint="admin/classes"
        searchKeys={["name", "subjectName", "classroom", "teacherName"]}
        createConfig={{
          title: "Add Class",
          endpoint: "admin/classes",
          method: "POST",
          submitText: "Create",
          fields: [
            { name: "teacherId", label: "Teacher ID", required: true },
            { name: "classroom", label: "Phòng học", required: true },
            { name: "name", label: "Mã lớp", required: true },
            { name: "subjectName", label: "Tên môn học", required: true },
          ],
        }}
        updateConfig={{
          title: "Edit Class",
          endpoint: "admin/classes/{id}",
          method: "PUT",
          submitText: "Save",
          fields: [
            { name: "id", label: "Class ID", required: true },
            { name: "teacherId", label: "Teacher ID", required: true },
            { name: "classroom", label: "Phòng học", required: true },
            { name: "name", label: "Mã lớp", required: true },
            { name: "subjectName", label: "Tên môn học", required: true },
          ],
        }}
        deleteConfig={{
          title: "Delete Class",
          endpoint: "admin/classes/{id}",
          method: "DELETE",
          submitText: "Delete",
          fields: [{ name: "id", label: "Class ID", required: true }],
        }}
      />
    </>
  );
}
