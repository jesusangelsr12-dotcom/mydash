// ── Core domain model ─────────────────────────────────────────────────────
// Strict separation of two layers:
//   1. DATA   → datasets + relationships (a single source of truth)
//   2. VIEWS  → dashboards = JSON config that *points* at the data
// A client can build radically different views over the same data without
// ever touching (or duplicating) the underlying datasets.

export type FieldType = "string" | "number" | "date";
export type FieldRole = "dimension" | "measure";

export interface Column {
  name: string;
  type: FieldType;
  role: FieldRole;
  /** Distinct value count — drives the dimension/measure heuristic. */
  cardinality: number;
  /** A few example values, shown in the data explorer. */
  sample: (string | number)[];
}

export interface Dataset {
  id: string;
  name: string;
  columns: Column[];
  rows: Row[];
}

export type Row = Record<string, string | number | null>;

/** A 1-hop relationship between two datasets via a shared key. */
export interface Relationship {
  id: string;
  leftDatasetId: string;
  leftColumn: string;
  rightDatasetId: string;
  rightColumn: string;
  /** How confident the auto-detector was (0–1). */
  confidence: number;
}

// ── View layer ─────────────────────────────────────────────────────────────

export type Aggregation = "count" | "countDistinct" | "sum" | "avg" | "min" | "max";
export type ChartType = "bar" | "stackedBar" | "line" | "area" | "donut" | "kpi";

/** A reference to a field living in a specific dataset. */
export interface FieldRef {
  datasetId: string;
  column: string;
}

export interface MeasureSpec {
  /** Always references a dataset (+ column). With agg "count" the column value
   *  is ignored and we simply count the rows of that dataset. */
  ref: FieldRef;
  agg: Aggregation;
  label?: string;
}

export interface Widget {
  id: string;
  title: string;
  chart: ChartType;
  measure: MeasureSpec;
  /** Primary grouping (e.g. Business Unit). Omitted for KPI tiles. */
  dimension?: FieldRef;
  /** Optional secondary grouping (e.g. Location within a BU) → stack/series. */
  breakdown?: FieldRef;
  /** Max categories to show (top-N by measure), rest grouped as "Otros". */
  topN?: number;
  layout: { x: number; y: number; w: number; h: number };
}

export interface Dashboard {
  id: string;
  name: string;
  widgets: Widget[];
}
