import type { Row } from "./types";

// ── Synthetic HR sample data ────────────────────────────────────────────────
// Two related files, joined by "Número de Empleado":
//   • Empleados → Business Unit, Location, Seniority Date, Tenure, Performance
//   • Bajas     → who left, when, and why (a subset of employees)
// Deterministic (seeded) so the example looks the same every load.

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BUSINESS_UNITS = [
  "Tecnología",
  "Finanzas",
  "Operaciones",
  "Recursos Humanos",
  "Ventas",
  "Marketing",
];

const BU_LOCATIONS: Record<string, string[]> = {
  Tecnología: ["CDMX", "Guadalajara", "Monterrey"],
  Finanzas: ["CDMX", "Monterrey"],
  Operaciones: ["Querétaro", "Monterrey", "Tijuana"],
  "Recursos Humanos": ["CDMX", "Mérida"],
  Ventas: ["CDMX", "Guadalajara", "Mérida", "Tijuana"],
  Marketing: ["CDMX", "Guadalajara"],
};

const SENIORITY = ["Junior", "Semi Senior", "Senior", "Lead", "Manager", "Director"];
const FIRST = ["Ana", "Luis", "María", "Carlos", "Sofía", "Jorge", "Valeria", "Diego", "Elena", "Pablo", "Renata", "Andrés", "Camila", "Iván", "Lucía", "Mateo"];
const LAST = ["García", "Hernández", "López", "Martínez", "González", "Pérez", "Sánchez", "Ramírez", "Torres", "Flores", "Rivera", "Mendoza", "Cruz", "Ortega"];

const MOTIVOS = [
  "Mejor oferta",
  "Reestructura",
  "Bajo desempeño",
  "Motivos personales",
  "Reubicación",
  "Fin de contrato",
];

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function generateSample(): { empleados: Row[]; bajas: Row[] } {
  const rng = mulberry32(20260603);
  const N = 600;
  const empleados: Row[] = [];
  const today = new Date("2026-06-03");

  for (let i = 0; i < N; i++) {
    const id = 10000 + i;
    const bu = pick(rng, BUSINESS_UNITS);
    const location = pick(rng, BU_LOCATIONS[bu]);
    // Seniority date between 2014 and early 2025.
    const start = new Date(2014, 0, 1).getTime();
    const end = new Date(2025, 2, 1).getTime();
    const seniority = new Date(start + rng() * (end - start));
    const tenureYears = +(
      (today.getTime() - seniority.getTime()) /
      (365.25 * 24 * 3600 * 1000)
    ).toFixed(1);

    empleados.push({
      "Número de Empleado": id,
      Nombre: `${pick(rng, FIRST)} ${pick(rng, LAST)}`,
      "Business Unit": bu,
      Location: location,
      Seniority: pick(rng, SENIORITY),
      "Seniority Date": isoDate(seniority),
      "Tenure (años)": tenureYears,
      "Performance 2023": +(2.6 + rng() * 2.4).toFixed(1),
      "Performance 2024": +(2.6 + rng() * 2.4).toFixed(1),
      "Performance 2025": +(2.6 + rng() * 2.4).toFixed(1),
    });
  }

  // ~18% attrition over the last 14 months, biased toward a couple of BUs.
  const bajas: Row[] = [];
  for (const e of empleados) {
    const bu = e["Business Unit"] as string;
    const baseRate = bu === "Ventas" || bu === "Operaciones" ? 0.27 : 0.13;
    if (rng() < baseRate) {
      const offsetDays = Math.floor(rng() * 420);
      const fecha = new Date(today.getTime() - offsetDays * 24 * 3600 * 1000);
      bajas.push({
        "Número de Empleado": e["Número de Empleado"],
        "Fecha Baja": isoDate(fecha),
        Motivo: pick(rng, MOTIVOS),
        Tipo: rng() < 0.7 ? "Voluntaria" : "Involuntaria",
      });
    }
  }

  return { empleados, bajas };
}
