import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { generateSample } from "../src/lib/sampleData";
import type { Row } from "../src/lib/types";

// Emits the synthetic HR data as downloadable CSV files under public/samples
// so users can open them in Excel and treat them as "real" example uploads.

function toCsv(rows: Row[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ].join("\n");
}

const { empleados, bajas } = generateSample();
const dir = join(process.cwd(), "public", "samples");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "empleados.csv"), toCsv(empleados));
writeFileSync(join(dir, "bajas.csv"), toCsv(bajas));
console.log(`✓ empleados.csv (${empleados.length} filas)`);
console.log(`✓ bajas.csv (${bajas.length} filas)`);
