import { getAttendanceChartBundle } from "@/services/admin-api";
import { cn } from "@/lib/utils";
import { AttendancePresenceDonutChart } from "./presence-donut-chart";
import { AttendancePresenceStackedChart } from "./presence-stacked-chart";
import { AttendanceRateRadialChart } from "./rate-radial-chart";
import { AttendanceScaleColumnChart } from "./scale-column-chart";
import { ClassAttendancePanel } from "./class-attendance-panel";

export async function AttendanceChartsSection() {
  const bundle = await getAttendanceChartBundle();

  return (
    <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-9 2xl:gap-7.5">
      <div
        className={cn(
          "col-span-12 grid gap-2 rounded-[10px] bg-white px-7.5 pb-6 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-7",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
              Quy mô hệ thống
            </h2>
            <p className="mt-1 text-sm text-dark-6">
              Dữ liệu từ báo cáo tổng — sinh viên, giảng viên, lớp, buổi điểm danh.
            </p>
          </div>
        </div>
        <AttendanceScaleColumnChart
          categories={bundle.scaleCategories}
          values={bundle.scaleValues}
        />
      </div>

      <div
        className={cn(
          "col-span-12 rounded-[10px] bg-white px-7.5 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-5",
        )}
      >
        <div className="mb-2">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            Phân bổ lượt điểm danh
          </h2>
          <p className="mt-1 text-sm text-dark-6">Có mặt và vắng (tích lũy toàn hệ thống).</p>
        </div>
        <AttendancePresenceStackedChart
          present={bundle.presentCount}
          absent={bundle.absentCount}
        />
      </div>

      <div
        className={cn(
          "col-span-12 grid grid-rows-[auto_1fr] gap-9 rounded-[10px] bg-white p-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-5",
        )}
      >
        <div>
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            Tỷ lệ có mặt / vắng
          </h2>
          <p className="mt-1 text-sm text-dark-6">So sánh theo số lượt ghi nhận.</p>
        </div>
        <div className="grid place-items-center">
          <AttendancePresenceDonutChart
            present={bundle.presentCount}
            absent={bundle.absentCount}
          />
        </div>
      </div>

      <div
        className={cn(
          "col-span-12 rounded-[10px] bg-white p-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-7",
        )}
      >
        <h2 className="mb-2 text-body-2xlg font-bold text-dark dark:text-white">
          Tỷ lệ điểm danh (chung)
        </h2>
        <p className="mb-2 text-sm text-dark-6">
          Giá trị từ API thống kê hệ thống (cùng nguồn với thẻ KPI phía trên).
        </p>
        <AttendanceRateRadialChart percent={bundle.attendancePercent} />
      </div>

      <ClassAttendancePanel />
    </div>
  );
}
