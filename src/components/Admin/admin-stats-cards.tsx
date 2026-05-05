import { getAttendanceKpis } from "@/services/admin-api";
import * as icons from "@/app/(home)/_components/overview-cards/icons";
import type { SVGProps } from "react";
import * as React from "react";

const KEY_ICONS: Record<string, React.FC<SVGProps<SVGSVGElement>>> = {
  totalStudents: icons.Users,
  totalTeachers: icons.Profit,
  totalClasses: icons.Product,
};

export async function AdminStatsCards() {
  const items = await getAttendanceKpis();

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3 2xl:gap-7.5">
      {items.map((item) => {
        const Icon = KEY_ICONS[item.key] ?? icons.Views;
        return (
          <div
            key={item.key}
            className="rounded-[10px] border border-stroke bg-white p-6 shadow-1 dark:border-dark-3 dark:bg-gray-dark"
          >
            <Icon width={52} height={52} className="shrink-0" aria-hidden />
            <div className="mt-4">
              <p className="text-heading-4 font-bold leading-tight text-dark dark:text-white">
                {item.value}
              </p>
              <p className="mt-1.5 text-sm font-medium text-dark-6">{item.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
