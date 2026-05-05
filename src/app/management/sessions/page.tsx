import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { SessionsManagement } from "./sessions-management";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sessions",
};

export default function SessionsPage() {
  return (
    <>
      <Breadcrumb pageName="Sessions" />
      <SessionsManagement />
    </>
  );
}
