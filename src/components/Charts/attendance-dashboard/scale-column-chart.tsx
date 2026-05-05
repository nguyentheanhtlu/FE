"use client";

import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

type Props = {
  categories: string[];
  values: number[];
};

export function AttendanceScaleColumnChart({ categories, values }: Props) {
  const options: ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false },
      fontFamily: "inherit",
    },
    colors: ["#5750F1"],
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: "52%",
      },
    },
    dataLabels: { enabled: false },
    grid: {
      strokeDashArray: 5,
      yaxis: { lines: { show: true } },
    },
    xaxis: {
      categories,
      labels: {
        rotateAlways: categories.some((c) => c.length > 8),
        rotate: -20,
        style: { fontSize: "12px" },
      },
    },
    yaxis: {
      labels: {
        formatter: (v) => String(Math.round(Number(v))),
      },
    },
    tooltip: {
      y: {
        formatter: (v) => String(Math.round(Number(v))),
      },
    },
  };

  return (
    <div className="-ml-1 min-h-[310px]">
      <Chart
        options={options}
        series={[{ name: "Số lượng", data: values }]}
        type="bar"
        height={310}
      />
    </div>
  );
}
