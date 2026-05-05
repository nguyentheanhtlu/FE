import { Suspense } from "react";
import { AdminStatsCards } from "@/components/Admin/admin-stats-cards";
import { AttendanceChartsSection } from "@/components/Charts/attendance-dashboard/attendance-charts-section";

export default async function Home() {
  return (
    <>
      <Suspense
        fallback={<div className="mb-4 h-28 animate-pulse rounded-[10px] bg-white dark:bg-gray-dark" />}
      >
        <AdminStatsCards />
      </Suspense>

      <Suspense
        fallback={
          <div className="mt-4 h-[420px] animate-pulse rounded-[10px] bg-white dark:bg-gray-dark md:h-[520px]" />
        }
      >
        <AttendanceChartsSection />
      </Suspense>
    </>
  );
}
