import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Dashboard, Dataset, Relationship } from "./types";

// ── Local persistence (Phase 1) ─────────────────────────────────────────────
// Everything lives in the browser via IndexedDB so the experience is instant
// and self-contained. Phase 2 swaps this module for Supabase (datasets in
// Postgres/Storage, dashboards as rows) behind the same interface — the rest
// of the app keeps calling load*/save* without changes.

interface MyDashDB extends DBSchema {
  datasets: { key: string; value: Dataset };
  relationships: { key: string; value: Relationship };
  meta: { key: string; value: unknown };
}

const DASHBOARD_KEY = "dashboard";

let dbp: Promise<IDBPDatabase<MyDashDB>> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB<MyDashDB>("mydash", 1, {
      upgrade(d) {
        d.createObjectStore("datasets", { keyPath: "id" });
        d.createObjectStore("relationships", { keyPath: "id" });
        d.createObjectStore("meta");
      },
    });
  }
  return dbp;
}

export async function loadAll(): Promise<{
  datasets: Dataset[];
  relationships: Relationship[];
  dashboard: Dashboard | null;
}> {
  const d = await db();
  const [datasets, relationships, dashboard] = await Promise.all([
    d.getAll("datasets"),
    d.getAll("relationships"),
    d.get("meta", DASHBOARD_KEY) as Promise<Dashboard | undefined>,
  ]);
  return { datasets, relationships, dashboard: dashboard ?? null };
}

export async function saveDatasets(datasets: Dataset[]) {
  const d = await db();
  const tx = d.transaction("datasets", "readwrite");
  await Promise.all(datasets.map((ds) => tx.store.put(ds)));
  await tx.done;
}

export async function saveRelationships(rels: Relationship[]) {
  const d = await db();
  const tx = d.transaction("relationships", "readwrite");
  await tx.store.clear();
  await Promise.all(rels.map((r) => tx.store.put(r)));
  await tx.done;
}

export async function saveDashboard(dashboard: Dashboard) {
  const d = await db();
  await d.put("meta", dashboard, DASHBOARD_KEY);
}

export async function resetAll() {
  const d = await db();
  await Promise.all([
    d.clear("datasets"),
    d.clear("relationships"),
    d.clear("meta"),
  ]);
}
