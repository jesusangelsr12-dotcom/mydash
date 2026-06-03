import type { Dataset, Relationship } from "./types";

const uid = () => Math.random().toString(36).slice(2, 10);

// ── Automatic relationship detection ────────────────────────────────────────
// The single hardest UX problem in self-service BI is asking non-technical
// users to define joins. So we don't: we detect candidate keys by looking for
// column pairs (across datasets) whose VALUES overlap heavily, and surface them
// in plain language for one-click confirmation.

function valueSet(ds: Dataset, col: string): Set<string> {
  const s = new Set<string>();
  for (const r of ds.rows) {
    const v = r[col];
    if (v !== null && v !== "") s.add(String(v));
  }
  return s;
}

/** Overlap of B's keys that are found in A's key set (directional). */
function overlap(a: Set<string>, b: Set<string>): number {
  if (b.size === 0) return 0;
  let hit = 0;
  for (const v of b) if (a.has(v)) hit++;
  return hit / b.size;
}

export function detectRelationships(datasets: Dataset[]): Relationship[] {
  const out: Relationship[] = [];

  for (let i = 0; i < datasets.length; i++) {
    for (let j = i + 1; j < datasets.length; j++) {
      const A = datasets[i];
      const B = datasets[j];
      let best: Relationship | null = null;

      for (const ca of A.columns) {
        for (const cb of B.columns) {
          // Only consider dimension-like / id-like columns as keys.
          if (ca.role !== "dimension" || cb.role !== "dimension") continue;
          const sa = valueSet(A, ca.name);
          const sb = valueSet(B, cb.name);
          if (sa.size < 2 || sb.size < 2) continue;

          // Confidence = best directional overlap, nudged up when the column
          // names are similar (e.g. both "Número de Empleado").
          const direction = Math.max(overlap(sa, sb), overlap(sb, sa));
          const nameMatch = normalizeName(ca.name) === normalizeName(cb.name) ? 0.15 : 0;
          const confidence = Math.min(1, direction + nameMatch);
          if (confidence < 0.5) continue;

          if (!best || confidence > best.confidence) {
            best = {
              id: uid(),
              leftDatasetId: A.id,
              leftColumn: ca.name,
              rightDatasetId: B.id,
              rightColumn: cb.name,
              confidence,
            };
          }
        }
      }
      if (best) out.push(best);
    }
  }
  return out;
}

function normalizeName(n: string): string {
  // Strip combining diacritical marks (U+0300–U+036F) so "Número" === "numero".
  return n
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/** Find a relationship that connects two datasets, in either direction. */
export function relationshipBetween(
  rels: Relationship[],
  aId: string,
  bId: string,
): Relationship | undefined {
  return rels.find(
    (r) =>
      (r.leftDatasetId === aId && r.rightDatasetId === bId) ||
      (r.leftDatasetId === bId && r.rightDatasetId === aId),
  );
}
