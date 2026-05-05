import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { CrudTableWithModal } from "@/components/Admin/crud-table-with-modal";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Students",
};

export default function StudentsPage() {
  return (
    <>
      <Breadcrumb pageName="Students" />
      <CrudTableWithModal
        title="Student Management"
        listEndpoint="admin/students"
        searchKeys={["studentCode", "fullName"]}
        createConfig={{
          title: "Add Student",
          endpoint: "admin/students",
          method: "POST",
          submitText: "Create",
          fields: [
            { name: "studentCode", label: "Student Code", required: true },
            { name: "fullName", label: "Full Name", required: true },
            { name: "age", label: "Age", required: true },
            { name: "department", label: "Department", required: true },
            { name: "email", label: "Email", required: true },
            { name: "password", label: "Password", required: true },
          ],
        }}
        updateConfig={{
          title: "Edit Student",
          endpoint: "admin/students/{studentCode}",
          method: "PUT",
          submitText: "Save",
          fields: [
            { name: "studentCode", label: "Student Code", required: true },
            { name: "fullName", label: "Full Name", required: true },
            { name: "age", label: "Age", required: true },
            { name: "department", label: "Department", required: true },
            { name: "email", label: "Email", required: true },
            { name: "password", label: "Password", required: true },
          ],
        }}
        deleteConfig={{
          title: "Delete Student",
          endpoint: "admin/students/{studentCode}",
          method: "DELETE",
          submitText: "Delete",
          fields: [{ name: "studentCode", label: "Student Code", required: true }],
        }}
      />
    </>
  );
}
