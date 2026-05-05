"use client";

import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

type Props = {
  present: number;
  absent: number;
};

export function AttendancePresenceStackedChart({ present, absent }: Props) {
  const options: ApexOptions = {
    colors: ["#3FD97F", "#F56060"],
    chart: {
      type: "bar",
      stacked: true,
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: "inherit",
    },
    plotOptions: {
      bar: {
        horizontal: false,
        borderRadius: 4,
        columnWidth: "35%",
        borderRadiusApplication: "end",
        borderRadiusWhenStacked: "last",
      },
    },
    dataLabels: { enabled: false },
    grid: {
      strokeDashArray: 5,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    xaxis: {
      categories: ["Tích lũy hệ thống"],
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    legend: {
      position: "top",
      horizontalAlign: "left",
      fontFamily: "inherit",
      fontWeight: 500,
      fontSize: "14px",
      markers: { size: 9, shape: "circle" },
    },
    fill: { opacity: 1 },
    tooltip: {
      y: {
        formatter: (v) => String(Math.round(Number(v))),
      },
    },
  };

  return (
    <div className="-ml-3.5 mt-3 min-h-[370px]">
      <Chart
        options={options}
        series={[
          { name: "Lượt có mặt", data: [present] },
          { name: "Lượt vắng", data: [absent] },
        ]}
        type="bar"
        height={370}
      />
    </div>
  );
}
