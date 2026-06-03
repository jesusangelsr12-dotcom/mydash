import type { EChartsOption } from "echarts";
import type { QueryResult } from "./aggregate";
import type { ChartType } from "./types";

// ── Chart theming ───────────────────────────────────────────────────────────
// Every visual decision here is deliberate: restrained palette, no chartjunk,
// hairline gridlines, generous whitespace, tabular numbers in tooltips.
// The goal is charts that look hand-crafted, not framework-default.

const INK = "#0A0A0A";
const MUTE = "#9A9A9A";
const GRID = "#EFEFEF";
const FONT = "var(--font-inter), system-ui, sans-serif";

// A curated categorical palette: one confident blue lead, then desaturated
// supporting hues that stay calm on a white canvas.
export const PALETTE = [
  "#3B5BFF", // accent blue (lead)
  "#0A0A0A", // ink
  "#13B981", // emerald
  "#F59E0B", // amber
  "#A855F7", // violet
  "#EC4899", // pink
  "#14B8A6", // teal
  "#94A3B8", // slate
];

const numberFmt = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 });
export const fmtNum = (n: number) => numberFmt.format(n);

const baseGrid = { left: 8, right: 16, top: 28, bottom: 8, containLabel: true };

const axisCommon = {
  axisLine: { show: false },
  axisTick: { show: false },
  axisLabel: { color: MUTE, fontSize: 11, fontFamily: FONT },
};

const tooltip: EChartsOption["tooltip"] = {
  trigger: "axis",
  backgroundColor: "#FFFFFF",
  borderColor: GRID,
  borderWidth: 1,
  padding: [10, 12],
  textStyle: { color: INK, fontFamily: FONT, fontSize: 12 },
  extraCssText: "box-shadow: 0 8px 30px rgba(10,10,10,0.10); border-radius: 10px;",
  axisPointer: { type: "shadow", shadowStyle: { color: "rgba(10,10,10,0.03)" } },
  valueFormatter: (v) => fmtNum(Number(v)),
};

const legend: EChartsOption["legend"] = {
  type: "scroll",
  bottom: 0,
  icon: "circle",
  itemWidth: 8,
  itemHeight: 8,
  itemGap: 16,
  textStyle: { color: MUTE, fontSize: 11, fontFamily: FONT },
};

export function buildOption(chart: ChartType, result: QueryResult): EChartsOption {
  const { categories, series } = result;
  const multi = series.length > 1;
  const showLegend = multi;
  const grid = { ...baseGrid, bottom: showLegend ? 28 : 8 };

  if (chart === "donut") {
    const s = series[0] ?? { data: [] };
    return {
      color: PALETTE,
      tooltip: {
        ...tooltip,
        trigger: "item",
        valueFormatter: (v) => fmtNum(Number(v)),
      },
      legend: { ...legend, left: 0, top: "center", orient: "vertical", bottom: undefined },
      series: [
        {
          type: "pie",
          radius: ["58%", "82%"],
          center: ["62%", "50%"],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: "#fff", borderWidth: 3 },
          label: { show: false },
          data: categories.map((c, i) => ({ name: c, value: s.data[i] })),
        },
      ],
    };
  }

  const isLine = chart === "line" || chart === "area";
  const stacked = chart === "stackedBar";

  return {
    color: PALETTE,
    tooltip,
    legend: showLegend ? legend : undefined,
    grid,
    xAxis: {
      type: "category",
      data: categories,
      ...axisCommon,
      axisLabel: { ...axisCommon.axisLabel, interval: 0, hideOverlap: true },
    },
    yAxis: {
      type: "value",
      ...axisCommon,
      splitLine: { lineStyle: { color: GRID, type: [4, 4] } },
    },
    series: series.map((s, i) => ({
      name: s.name,
      type: isLine ? "line" : "bar",
      stack: stacked ? "total" : undefined,
      data: s.data,
      smooth: isLine ? 0.35 : undefined,
      symbol: "circle",
      symbolSize: 6,
      showSymbol: false,
      lineStyle: isLine ? { width: 2.5 } : undefined,
      areaStyle:
        chart === "area"
          ? { opacity: 0.12 }
          : undefined,
      barMaxWidth: 34,
      itemStyle: {
        borderRadius: isLine ? 0 : stacked ? 0 : [4, 4, 0, 0],
        color: !multi && !isLine ? PALETTE[0] : PALETTE[i % PALETTE.length],
      },
      emphasis: { focus: "series" },
    })),
  };
}
