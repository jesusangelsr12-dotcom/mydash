import type {
  Aggregation,
  Dataset,
  FieldRef,
  Relationship,
  Row,
  Widget,
} from "./types";
import { relationshipBetween } from "./join";

// ── Join-aware aggregation engine (runs in the browser, ≤50k rows) ──────────
// Given a widget, we:
//   1. pick a BASE dataset (the one the measure lives on — the "fact"),
//   2. resolve dimension/breakdown values per base row, following a 1-hop
//      relationship when the field lives on another dataset,
//   3. group + aggregate.
// This is what powers "count of bajas (fact) BY Business Unit (lives on the
// empleados dimension table)".

export interface QueryResult {
  categories: string[]; // primary dimension values
  series: { name: string; data: number[] }[]; // one per breakdown value
}

const OTHERS = "Otros";
const BLANK = "(sin dato)";

function byId(datasets: Dataset[], id: string) {
  const d = datasets.find((x) => x.id === id);
  if (!d) throw new Error(`Dataset ${id} no encontrado`);
  return d;
}

/**
 * Build an accessor that, given a row of `base`, returns the value of `field`.
 * If the field lives on another dataset, we precompute a lookup map keyed by
 * the join column for O(1) resolution.
 */
function makeResolver(
  base: Dataset,
  field: FieldRef,
  datasets: Dataset[],
  rels: Relationship[],
): (row: Row) => string {
  if (field.datasetId === base.id) {
    return (row) => {
      const v = row[field.column];
      return v === null || v === "" ? BLANK : String(v);
    };
  }

  const target = byId(datasets, field.datasetId);
  const rel = relationshipBetween(rels, base.id, target.id);
  if (!rel) {
    // No relationship → cannot join; treat as blank rather than throwing.
    return () => BLANK;
  }
  const baseKey = rel.leftDatasetId === base.id ? rel.leftColumn : rel.rightColumn;
  const targetKey = rel.leftDatasetId === target.id ? rel.leftColumn : rel.rightColumn;

  const lookup = new Map<string, string>();
  for (const r of target.rows) {
    const k = r[targetKey];
    if (k === null) continue;
    const v = r[field.column];
    lookup.set(String(k), v === null || v === "" ? BLANK : String(v));
  }
  return (row) => {
    const k = row[baseKey];
    if (k === null) return BLANK;
    return lookup.get(String(k)) ?? BLANK;
  };
}

function applyAgg(values: number[], agg: Aggregation): number {
  if (agg === "count") return values.length;
  if (agg === "countDistinct") return new Set(values).size;
  if (values.length === 0) return 0;
  if (agg === "sum") return values.reduce((a, b) => a + b, 0);
  if (agg === "avg") return values.reduce((a, b) => a + b, 0) / values.length;
  if (agg === "min") return Math.min(...values);
  if (agg === "max") return Math.max(...values);
  return values.length;
}

export function runQuery(
  widget: Widget,
  datasets: Dataset[],
  rels: Relationship[],
): QueryResult {
  // The base dataset is always the one the measure lives on (the "fact").
  const base = byId(datasets, widget.measure.ref.datasetId);

  const dimOf = widget.dimension
    ? makeResolver(base, widget.dimension, datasets, rels)
    : () => "Total";
  const brkOf = widget.breakdown
    ? makeResolver(base, widget.breakdown, datasets, rels)
    : null;
  const valOf = (row: Row): number => {
    const v = row[widget.measure.ref.column];
    return typeof v === "number" ? v : Number(v) || 0;
  };

  // Bucket raw measure values by (category, breakdown).
  const buckets = new Map<string, Map<string, number[]>>();
  const catTotals = new Map<string, number>();
  for (const row of base.rows) {
    const cat = dimOf(row);
    const brk = brkOf ? brkOf(row) : "·";
    if (!buckets.has(cat)) buckets.set(cat, new Map());
    const inner = buckets.get(cat)!;
    if (!inner.has(brk)) inner.set(brk, []);
    inner.get(brk)!.push(valOf(row));
    catTotals.set(cat, (catTotals.get(cat) ?? 0) + 1);
  }

  // Top-N categories by row volume, the rest folded into "Otros".
  let categories = [...buckets.keys()].sort(
    (a, b) => (catTotals.get(b) ?? 0) - (catTotals.get(a) ?? 0),
  );
  const topN = widget.topN ?? 12;
  let folded: string[] = [];
  if (categories.length > topN) {
    folded = categories.slice(topN);
    categories = categories.slice(0, topN);
  }

  // `seriesKeys` index the buckets; `name` is what the chart legend shows.
  const seriesKeys = brkOf
    ? [...new Set([...buckets.values()].flatMap((m) => [...m.keys()]))]
    : ["·"];

  const series = seriesKeys.map((key) => ({
    key,
    name: brkOf ? key : widget.measure.label ?? "Valor",
    data: categories.map((cat) =>
      round(applyAgg(buckets.get(cat)?.get(key) ?? [], widget.measure.agg)),
    ),
  }));

  // Fold trimmed categories into a single "Otros" bucket.
  if (folded.length) {
    categories.push(OTHERS);
    for (const s of series) {
      const merged = folded.flatMap((cat) => buckets.get(cat)?.get(s.key) ?? []);
      s.data.push(round(applyAgg(merged, widget.measure.agg)));
    }
  }

  return { categories, series: series.map(({ name, data }) => ({ name, data })) };
}

/** Single-number result for KPI tiles. */
export function runKpi(widget: Widget, datasets: Dataset[]): number {
  const base = byId(datasets, widget.measure.ref.datasetId);
  if (widget.measure.agg === "count") return base.rows.length;
  const values = base.rows
    .map((r) => r[widget.measure.ref.column])
    .filter((v) => v !== null)
    .map((v) => (typeof v === "number" ? v : Number(v) || 0));
  return round(applyAgg(values, widget.measure.agg));
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
