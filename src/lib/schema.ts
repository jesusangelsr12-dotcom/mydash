import type { Column, FieldType, Row } from "./types";

// ── Schema inference ────────────────────────────────────────────────────────
// For each column we infer (a) a data type and (b) a semantic role:
//   dimension → something you group/filter BY (Business Unit, Location)
//   measure   → something you aggregate (Performance, counts)
// The heuristic: numbers are measures unless they look like identifiers or
// have very low cardinality; text/dates are dimensions.

const DATE_HINTS = /(date|fecha|día|dia|day|alta|baja|ingreso)/i;
const ID_HINTS = /(\bid\b|número|numero|num\b|employee|empleado|folio|clave)/i;

function looksLikeDate(v: string): boolean {
  if (DATE_HINTS.test(v)) return false; // header check handled separately
  const t = Date.parse(v);
  if (Number.isNaN(t)) return false;
  // Guard against bare integers being parsed as years/timestamps.
  return /[-/]/.test(v) || /\d{4}/.test(v);
}

function detectType(name: string, values: (string | number | null)[]): FieldType {
  const nonNull = values.filter((v) => v !== null && v !== "");
  if (nonNull.length === 0) return "string";

  const allNumeric = nonNull.every((v) => typeof v === "number" || !Number.isNaN(Number(v)));
  if (DATE_HINTS.test(name)) {
    const someParse = nonNull.some((v) => typeof v === "string" && !Number.isNaN(Date.parse(v)));
    if (someParse) return "date";
  }
  if (allNumeric) return "number";

  const dateish = nonNull.filter((v) => typeof v === "string" && looksLikeDate(v)).length;
  if (dateish / nonNull.length > 0.7) return "date";

  return "string";
}

function inferRole(
  name: string,
  type: FieldType,
  cardinality: number,
  rowCount: number,
): Column["role"] {
  // Identifier-looking columns are dimensions (join keys), never measures.
  if (ID_HINTS.test(name)) return "dimension";
  if (type === "date") return "dimension";
  if (type === "string") return "dimension";
  // Numeric: high-cardinality continuous numbers are measures; a numeric column
  // with very few distinct values behaves like a category.
  if (cardinality <= 12 && cardinality / Math.max(rowCount, 1) < 0.1) return "dimension";
  return "measure";
}

export function inferColumns(rows: Row[]): Column[] {
  if (rows.length === 0) return [];
  const names = Object.keys(rows[0]);

  return names.map((name) => {
    const values = rows.map((r) => r[name]);
    const type = detectType(name, values);
    const distinct = new Set(
      values.filter((v) => v !== null && v !== "").map((v) => String(v)),
    );
    const cardinality = distinct.size;
    const role = inferRole(name, type, cardinality, rows.length);
    const sample = [...distinct].slice(0, 4).map((v) => {
      const n = Number(v);
      return type === "number" && !Number.isNaN(n) ? n : v;
    });
    return { name, type, role, cardinality, sample };
  });
}
