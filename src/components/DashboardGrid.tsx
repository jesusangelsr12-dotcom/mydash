"use client";

import GridLayout, { WidthProvider, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import type { Dataset, Relationship, Widget } from "@/lib/types";
import { WidgetCard } from "./WidgetCard";

const Grid = WidthProvider(GridLayout);

export function DashboardGrid({
  widgets,
  datasets,
  relationships,
  onLayoutChange,
  onEdit,
  onDelete,
}: {
  widgets: Widget[];
  datasets: Dataset[];
  relationships: Relationship[];
  onLayoutChange: (layout: Layout[]) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const layout: Layout[] = widgets.map((w) => ({
    i: w.id,
    x: w.layout.x,
    y: w.layout.y,
    w: w.layout.w,
    h: w.layout.h,
    minW: 2,
    minH: 2,
  }));

  return (
    <Grid
      className="layout"
      layout={layout}
      cols={12}
      rowHeight={88}
      margin={[16, 16]}
      containerPadding={[0, 0]}
      draggableHandle=".drag-handle"
      onLayoutChange={onLayoutChange}
      resizeHandles={["se"]}
    >
      {widgets.map((w) => (
        <div key={w.id}>
          <WidgetCard
            widget={w}
            datasets={datasets}
            relationships={relationships}
            onEdit={() => onEdit(w.id)}
            onDelete={() => onDelete(w.id)}
          />
        </div>
      ))}
    </Grid>
  );
}
