"use client";

import { compactFormat } from "@/lib/format-number";
import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";

const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

type Props = {
  present: number;
  absent: number;
};

export function AttendancePresenceDonutChart({ present, absent }: Props) {
  const total = present + absent;
  const data =
    total > 0
      ? [
          { name: "Có mặt", amount: present },
          { name: "Vắng", amount: absent },
        ]
      : [{ name: "Chưa có lượt ghi nhận", amount: 1 }];

  const chartOptions: ApexOptions = {
    chart: {
      type: "donut",
      fontFamily: "inherit",
    },
    colors: total > 0 ? ["#5750F1", "#0ABEF9"] : ["#E5E7EB"],
    labels: data.map((item) => item.name),
    legend: {
      show: true,
      position: "bottom",
      itemMargin: { horizontal: 10, vertical: 5 },
      formatter: (legendName, opts) => {
        const { seriesPercent } = opts.w.globals;
        return `${legendName}: ${seriesPercent[opts.seriesIndex]}%`;
      },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "80%",
          background: "transparent",
          labels: {
            show: true,
            total: {
              show: true,
              showAlways: true,
              label: "Tổng lượt ghi nhận",
              fontSize: "14px",
              fontWeight: "400",
            },
            value: {
              show: true,
              fontSize: "26px",
              fontWeight: "bold",
              formatter: () => (total > 0 ? compactFormat(total) : "—"),
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
    responsive: [
      {
        breakpoint: 640,
        options: { chart: { width: "100%" } },
      },
    ],
  };

  return (
    <Chart
      options={chartOptions}
      series={data.map((item) => item.amount)}
      type="donut"
    />
  );
}
