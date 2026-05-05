import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { CrudTableWithModal } from "@/components/Admin/crud-table-with-modal";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Teachers",
};

export default function TeachersPage() {
  return (
    <>
      <Breadcrumb pageName="Teachers" />
      <CrudTableWithModal
        title="Teacher Management"
        listEndpoint="admin/teachers"
        searchKeys={["teacherCode", "fullName"]}
        createConfig={{
          title: "Add Teacher",
          endpoint: "admin/teachers",
          method: "POST",
          submitText: "Create",
          fields: [
            { name: "teacherCode", label: "Teacher Code", required: true },
            { name: "fullName", label: "Full Name", required: true },
            { name: "age", label: "Age", required: true },
            { name: "email", label: "Email", required: true },
            { name: "password", label: "Password", required: true },
          ],
        }}
        updateConfig={{
          title: "Edit Teacher",
          endpoint: "admin/teachers/{teacherCode}",
          method: "PUT",
          submitText: "Save",
          fields: [
            { name: "teacherCode", label: "Teacher Code", required: true },
            { name: "fullName", label: "Full Name", required: true },
            { name: "age", label: "Age", required: true },
            { name: "email", label: "Email", required: true },
            { name: "password", label: "Password", required: true },
          ],
        }}
        deleteConfig={{
          title: "Delete Teacher",
          endpoint: "admin/teachers/{teacherCode}",
          method: "DELETE",
          submitText: "Delete",
          fields: [{ name: "teacherCode", label: "Teacher Code", required: true }],
        }}
      />
    </>
  );
}
