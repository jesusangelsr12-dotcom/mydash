"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Layout } from "react-grid-layout";
import type { Dashboard, Dataset, Relationship, Widget } from "@/lib/types";
import { parseWorkbook, datasetFromRows } from "@/lib/parse";
import { detectRelationships } from "@/lib/join";
import { generateSample } from "@/lib/sampleData";
import * as store from "@/lib/store";
import { DataPanel } from "@/components/DataPanel";
import { DashboardGrid } from "@/components/DashboardGrid";
import { WidgetEditor } from "@/components/WidgetEditor";
import { IconPlus, IconSpark } from "@/components/icons";

const uid = () => Math.random().toString(36).slice(2, 10);
const emptyDashboard = (): Dashboard => ({ id: uid(), name: "Mi dashboard", widgets: [] });

export default function Page() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [pendingRels, setPendingRels] = useState<Relationship[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard>(emptyDashboard());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Widget | null>(null);
  const [ready, setReady] = useState(false);

  // ── Load persisted state ──────────────────────────────────────────────
  useEffect(() => {
    store.loadAll().then(({ datasets, relationships, dashboard }) => {
      setDatasets(datasets);
      setRelationships(relationships);
      if (dashboard) setDashboard(dashboard);
      if (datasets.length > 1) {
        const detected = detectRelationships(datasets);
        setPendingRels(detected.filter((d) => !sameRel(relationships, d)));
      }
      setReady(true);
    });
  }, []);

  const persistDatasets = (ds: Dataset[]) => {
    setDatasets(ds);
    store.saveDatasets(ds);
  };
  const persistDashboard = (d: Dashboard) => {
    setDashboard(d);
    store.saveDashboard(d);
  };
  const persistRels = (r: Relationship[]) => {
    setRelationships(r);
    store.saveRelationships(r);
  };

  // ── Ingestion ─────────────────────────────────────────────────────────
  const ingest = useCallback(
    async (incoming: Dataset[]) => {
      const all = [...datasets, ...incoming];
      persistDatasets(all);
      if (all.length > 1) {
        const detected = detectRelationships(all);
        setPendingRels(detected.filter((d) => !sameRel(relationships, d)));
      }
    },
    [datasets, relationships],
  );

  const handleUpload = useCallback(
    async (files: FileList) => {
      const parsed: Dataset[] = [];
      for (const file of Array.from(files)) {
        const buf = await file.arrayBuffer();
        parsed.push(parseWorkbook(file.name, buf));
      }
      ingest(parsed);
    },
    [ingest],
  );

  const handleLoadSample = useCallback(() => {
    const { empleados, bajas } = generateSample();
    const emp = datasetFromRows("Empleados", empleados);
    const baj = datasetFromRows("Bajas", bajas);
    persistDatasets([emp, baj]);
    // Auto-confirm the obvious relationship so the example "just works".
    const rels = detectRelationships([emp, baj]);
    persistRels(rels);
    setPendingRels([]);
    persistDashboard(buildSampleDashboard(emp, baj));
  }, []);

  const confirmRelationship = (rel: Relationship) => {
    persistRels([...relationships, rel]);
    setPendingRels((p) => p.filter((r) => r.id !== rel.id));
  };

  const handleReset = () => {
    store.resetAll();
    setDatasets([]);
    setRelationships([]);
    setPendingRels([]);
    setDashboard(emptyDashboard());
  };

  // ── Widget CRUD ───────────────────────────────────────────────────────
  const nextY = useMemo(
    () => dashboard.widgets.reduce((m, w) => Math.max(m, w.layout.y + w.layout.h), 0),
    [dashboard.widgets],
  );

  const startNewWidget = () => {
    const ds = datasets[0];
    if (!ds) return;
    const firstDim = datasets
      .flatMap((d) => d.columns.map((c) => ({ d, c })))
      .find(({ c }) => c.role === "dimension");
    setDraft({
      id: uid(),
      title: "",
      chart: "bar",
      measure: { ref: { datasetId: ds.id, column: ds.columns[0].name }, agg: "count" },
      dimension: firstDim ? { datasetId: firstDim.d.id, column: firstDim.c.name } : undefined,
      topN: 12,
      layout: { x: 0, y: nextY, w: 6, h: 4 },
    });
    setEditingId(null);
  };

  const editingWidget = draft ?? dashboard.widgets.find((w) => w.id === editingId) ?? null;

  const saveWidget = (w: Widget) => {
    const exists = dashboard.widgets.some((x) => x.id === w.id);
    const widgets = exists
      ? dashboard.widgets.map((x) => (x.id === w.id ? w : x))
      : [...dashboard.widgets, w];
    persistDashboard({ ...dashboard, widgets });
    setDraft(null);
    setEditingId(null);
  };

  const deleteWidget = (id: string) =>
    persistDashboard({ ...dashboard, widgets: dashboard.widgets.filter((w) => w.id !== id) });

  const onLayoutChange = (layout: Layout[]) => {
    const map = new Map(layout.map((l) => [l.i, l]));
    const widgets = dashboard.widgets.map((w) => {
      const l = map.get(w.id);
      return l ? { ...w, layout: { x: l.x, y: l.y, w: l.w, h: l.h } } : w;
    });
    persistDashboard({ ...dashboard, widgets });
  };

  const hasData = datasets.length > 0;

  return (
    <div className="flex h-screen overflow-hidden">
      <DataPanel
        datasets={datasets}
        relationships={relationships}
        pendingRels={pendingRels}
        onUpload={handleUpload}
        onLoadSample={handleLoadSample}
        onConfirmRelationship={confirmRelationship}
        onReset={handleReset}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-canvas/80 px-8 py-4 backdrop-blur">
          <div>
            <input
              value={dashboard.name}
              onChange={(e) => persistDashboard({ ...dashboard, name: e.target.value })}
              className="bg-transparent text-[18px] font-semibold tracking-tight text-ink outline-none"
            />
            <p className="text-[12px] text-ink/40">
              {hasData
                ? `${dashboard.widgets.length} gráfica${dashboard.widgets.length === 1 ? "" : "s"}`
                : "Sin datos cargados"}
            </p>
          </div>
          {hasData && (
            <button
              onClick={startNewWidget}
              className="flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-[13px] font-medium text-white transition hover:bg-ink/90"
            >
              <IconPlus className="h-4 w-4" />
              Agregar gráfica
            </button>
          )}
        </header>

        <div className="flex-1 overflow-y-auto px-8 py-6">
          {!ready ? null : !hasData ? (
            <Welcome onLoadSample={handleLoadSample} />
          ) : dashboard.widgets.length === 0 ? (
            <EmptyDashboard onAdd={startNewWidget} />
          ) : (
            <DashboardGrid
              widgets={dashboard.widgets}
              datasets={datasets}
              relationships={relationships}
              onLayoutChange={onLayoutChange}
              onEdit={(id) => {
                setEditingId(id);
                setDraft(null);
              }}
              onDelete={deleteWidget}
            />
          )}
        </div>
      </main>

      {editingWidget && (
        <WidgetEditor
          datasets={datasets}
          initial={editingWidget}
          onSave={saveWidget}
          onClose={() => {
            setDraft(null);
            setEditingId(null);
          }}
        />
      )}
    </div>
  );
}

function sameRel(rels: Relationship[], r: Relationship): boolean {
  return rels.some(
    (x) =>
      x.leftDatasetId === r.leftDatasetId &&
      x.rightDatasetId === r.rightDatasetId &&
      x.leftColumn === r.leftColumn,
  );
}

// ── Empty / welcome states ────────────────────────────────────────────────
function Welcome({ onLoadSample }: { onLoadSample: () => void }) {
  return (
    <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white">
        <IconSpark className="h-6 w-6" />
      </div>
      <h1 className="text-[24px] font-semibold tracking-tight">
        Arma dashboards en minutos
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-ink/50">
        Sube un Excel o CSV (o varios). Detectamos las columnas, conectamos tus
        archivos por su llave común y te dejamos armar las vistas que quieras
        eligiendo parámetros — sin escribir una fórmula.
      </p>
      <button
        onClick={onLoadSample}
        className="mt-6 rounded-xl bg-ink px-5 py-3 text-[14px] font-medium text-white transition hover:bg-ink/90"
      >
        Probar con datos de ejemplo
      </button>
    </div>
  );
}

function EmptyDashboard({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/50 text-center">
      <p className="text-[15px] font-medium">Tu lienzo está vacío</p>
      <p className="mt-1 text-[13px] text-ink/45">
        Agrega tu primera gráfica eligiendo qué medir y cómo agruparlo.
      </p>
      <button
        onClick={onAdd}
        className="mt-5 flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-accent-ink"
      >
        <IconPlus className="h-4 w-4" />
        Agregar gráfica
      </button>
    </div>
  );
}

// ── Preset that reproduces the user's example brief ─────────────────────────
function buildSampleDashboard(emp: Dataset, baj: Dataset): Dashboard {
  const E = emp.id;
  const B = baj.id;
  const w = (o: Omit<Widget, "id">): Widget => ({ id: uid(), topN: 12, ...o });
  return {
    id: uid(),
    name: "Panel de Talento 2026",
    widgets: [
      w({
        title: "Total de bajas",
        chart: "kpi",
        measure: { ref: { datasetId: B, column: "Número de Empleado" }, agg: "count", label: "Bajas" },
        layout: { x: 0, y: 0, w: 3, h: 2 },
      }),
      w({
        title: "Plantilla activa",
        chart: "kpi",
        measure: { ref: { datasetId: E, column: "Número de Empleado" }, agg: "count", label: "Empleados" },
        layout: { x: 3, y: 0, w: 3, h: 2 },
      }),
      w({
        title: "Bajas por Business Unit · detalle por Location",
        chart: "stackedBar",
        measure: { ref: { datasetId: B, column: "Número de Empleado" }, agg: "count", label: "Bajas" },
        dimension: { datasetId: E, column: "Business Unit" },
        breakdown: { datasetId: E, column: "Location" },
        layout: { x: 6, y: 0, w: 6, h: 5 },
      }),
      w({
        title: "Antigüedad promedio por Business Unit",
        chart: "bar",
        measure: { ref: { datasetId: E, column: "Tenure (años)" }, agg: "avg", label: "Antigüedad (años)" },
        dimension: { datasetId: E, column: "Business Unit" },
        layout: { x: 0, y: 2, w: 6, h: 5 },
      }),
      w({
        title: "Bajas por Motivo",
        chart: "donut",
        measure: { ref: { datasetId: B, column: "Número de Empleado" }, agg: "count", label: "Bajas" },
        dimension: { datasetId: B, column: "Motivo" },
        layout: { x: 6, y: 5, w: 6, h: 5 },
      }),
      w({
        title: "Performance 2025 promedio por Business Unit",
        chart: "line",
        measure: { ref: { datasetId: E, column: "Performance 2025" }, agg: "avg", label: "Performance" },
        dimension: { datasetId: E, column: "Business Unit" },
        layout: { x: 0, y: 7, w: 6, h: 5 },
      }),
    ],
  };
}
