"use client";

import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

type Props = {
  percent: number;
};

export function AttendanceRateRadialChart({ percent }: Props) {
  const p = Math.min(100, Math.max(0, percent));

  const options: ApexOptions = {
    chart: {
      type: "radialBar",
      fontFamily: "inherit",
      toolbar: { show: false },
    },
    plotOptions: {
      radialBar: {
        hollow: { size: "68%" },
        track: { background: "#E8EDF2" },
        dataLabels: {
          name: {
            show: true,
            fontSize: "13px",
            fontWeight: "500",
            offsetY: -8,
          },
          value: {
            show: true,
            fontSize: "30px",
            fontWeight: "bold",
            offsetY: 6,
            formatter: () => `${p}%`,
          },
        },
      },
    },
    fill: {
      type: "gradient",
      gradient: {
        shade: "light",
        type: "horizontal",
        shadeIntensity: 0.5,
        gradientToColors: ["#0ABEF9"],
        inverseColors: false,
        opacityFrom: 1,
        opacityTo: 0.95,
        stops: [0, 100],
      },
    },
    colors: ["#5750F1"],
    labels: ["Tỷ lệ điểm danh"],
  };

  return (
    <div className="grid min-h-[320px] place-items-center py-4">
      <Chart options={options} series={[p]} type="radialBar" height={340} />
    </div>
  );
}
