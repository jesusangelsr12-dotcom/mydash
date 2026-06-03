"use client";

import { useMemo } from "react";
import type { Dataset, Relationship, Widget } from "@/lib/types";
import { runKpi, runQuery } from "@/lib/aggregate";
import { buildOption, fmtNum } from "@/lib/chartTheme";
import { Chart } from "./Chart";
import { IconGrip, IconTrash } from "./icons";

export function WidgetCard({
  widget,
  datasets,
  relationships,
  onEdit,
  onDelete,
}: {
  widget: Widget;
  datasets: Dataset[];
  relationships: Relationship[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isKpi = widget.chart === "kpi";

  const option = useMemo(() => {
    if (isKpi) return null;
    try {
      return buildOption(widget.chart, runQuery(widget, datasets, relationships));
    } catch {
      return null;
    }
  }, [widget, datasets, relationships, isKpi]);

  const kpiValue = useMemo(
    () => (isKpi ? runKpi(widget, datasets) : 0),
    [isKpi, widget, datasets],
  );

  return (
    <div className="group flex h-full flex-col rounded-xl border border-line bg-surface shadow-card">
      <header className="flex items-center gap-2 px-4 pt-3 pb-1">
        <span className="drag-handle cursor-grab text-ink/20 transition group-hover:text-ink/40 active:cursor-grabbing">
          <IconGrip className="h-4 w-4" />
        </span>
        <h3 className="truncate text-[13px] font-semibold tracking-tight">
          {widget.title || "Sin título"}
        </h3>
        <div className="ml-auto flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            onClick={onEdit}
            className="rounded-md px-2 py-1 text-[11px] text-ink/50 transition hover:bg-canvas hover:text-ink"
          >
            Editar
          </button>
          <button
            onClick={onDelete}
            className="rounded-md p-1 text-ink/40 transition hover:bg-canvas hover:text-red-500"
          >
            <IconTrash className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 px-2 pb-2">
        {isKpi ? (
          <div className="flex h-full flex-col items-start justify-center px-3">
            <span className="nums text-[40px] font-semibold leading-none tracking-tight">
              {fmtNum(kpiValue)}
            </span>
            <span className="mt-2 text-[12px] text-ink/45">
              {widget.measure.label ?? "Total"}
            </span>
          </div>
        ) : option ? (
          <Chart option={option} />
        ) : (
          <div className="flex h-full items-center justify-center text-[12px] text-ink/35">
            Configura la gráfica
          </div>
        )}
      </div>
    </div>
  );
}
