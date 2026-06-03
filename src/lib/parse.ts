import * as XLSX from "xlsx";
import type { Dataset, Row } from "./types";
import { inferColumns } from "./schema";

const uid = () => Math.random().toString(36).slice(2, 10);

/** Coerce a raw cell into our normalized value space (string | number | null). */
function normalize(v: unknown): string | number | null {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  if (s === "") return null;
  return s;
}

/** Parse an .xlsx / .csv ArrayBuffer (first sheet) into a typed Dataset. */
export function parseWorkbook(name: string, buf: ArrayBuffer): Dataset {
  const wb = XLSX.read(buf, { type: "array", cellDates: true });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
  const rows: Row[] = raw.map((r) => {
    const out: Row = {};
    for (const k of Object.keys(r)) out[k.trim()] = normalize(r[k]);
    return out;
  });
  return {
    id: uid(),
    name: name.replace(/\.(xlsx|xls|csv)$/i, ""),
    columns: inferColumns(rows),
    rows,
  };
}

/** Build a Dataset directly from in-memory rows (used for sample data). */
export function datasetFromRows(name: string, rows: Row[]): Dataset {
  return { id: uid(), name, columns: inferColumns(rows), rows };
}
