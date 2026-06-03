"use client";

import { useMemo, useState } from "react";
import type {
  Aggregation,
  ChartType,
  Dataset,
  FieldRef,
  Widget,
} from "@/lib/types";
import { IconClose } from "./icons";

const CHARTS: { id: ChartType; label: string }[] = [
  { id: "bar", label: "Barras" },
  { id: "stackedBar", label: "Apiladas" },
  { id: "line", label: "Línea" },
  { id: "area", label: "Área" },
  { id: "donut", label: "Dona" },
  { id: "kpi", label: "KPI" },
];

const AGGS: { id: Aggregation; label: string }[] = [
  { id: "sum", label: "Suma" },
  { id: "avg", label: "Promedio" },
  { id: "min", label: "Mínimo" },
  { id: "max", label: "Máximo" },
  { id: "countDistinct", label: "Distintos" },
];

interface FieldOption {
  ref: FieldRef;
  label: string;
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-ink/40">
      {children}
    </label>
  );
}

const fieldClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent-soft";

export function WidgetEditor({
  datasets,
  initial,
  onSave,
  onClose,
}: {
  datasets: Dataset[];
  initial: Widget;
  onSave: (w: Widget) => void;
  onClose: () => void;
}) {
  const [w, setW] = useState<Widget>(initial);

  const { dimensions, measures } = useMemo(() => {
    const dimensions: FieldOption[] = [];
    const measures: FieldOption[] = [];
    for (const ds of datasets) {
      for (const c of ds.columns) {
        const opt = { ref: { datasetId: ds.id, column: c.name }, label: `${ds.name} · ${c.name}` };
        if (c.role === "measure") measures.push(opt);
        else dimensions.push(opt);
      }
    }
    return { dimensions, measures };
  }, [datasets]);

  // "Count of rows" measures — one per dataset.
  const countOptions = datasets.map((ds) => ({
    value: `count::${ds.id}`,
    label: `Número de registros de ${ds.name}`,
    ref: { datasetId: ds.id, column: ds.columns[0]?.name ?? "" } as FieldRef,
  }));

  const refKey = (r?: FieldRef) => (r ? `${r.datasetId}::${r.column}` : "");
  const parseRef = (k: string): FieldRef | undefined => {
    if (!k) return undefined;
    const [datasetId, column] = k.split("::");
    return { datasetId, column };
  };

  const isCount = w.measure.agg === "count";
  const isKpi = w.chart === "kpi";

  const update = (patch: Partial<Widget>) => setW((p) => ({ ...p, ...patch }));

  const dsName = (id: string) => datasets.find((d) => d.id === id)?.name ?? "";
  const measureLabel = () => {
    if (isCount) return `Registros de ${dsName(w.measure.ref.datasetId)}`;
    const m = AGGS.find((a) => a.id === w.measure.agg)?.label ?? "";
    return `${m} de ${w.measure.ref.column}`;
  };

  const save = () => {
    onSave({ ...w, measure: { ...w.measure, label: measureLabel() } });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-ink/10 backdrop-blur-[2px]">
      <div className="flex h-full w-[380px] flex-col border-l border-line bg-canvas shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-[14px] font-semibold tracking-tight">Configurar gráfica</h2>
          <button onClick={onClose} className="text-ink/40 transition hover:text-ink">
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <div>
            <Label>Título</Label>
            <input
              className={fieldClass}
              value={w.title}
              placeholder="Ej. Bajas por Business Unit"
              onChange={(e) => update({ title: e.target.value })}
            />
          </div>

          <div>
            <Label>Tipo de gráfica</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {CHARTS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => update({ chart: c.id })}
                  className={`rounded-lg border px-2 py-2 text-[12px] font-medium transition ${
                    w.chart === c.id
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-surface text-ink/70 hover:border-ink/30"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label>Qué medir</Label>
            <select
              className={fieldClass}
              value={isCount ? `count::${w.measure.ref.datasetId}` : refKey(w.measure.ref)}
              onChange={(e) => {
                const v = e.target.value;
                const count = countOptions.find((c) => c.value === v);
                if (count) update({ measure: { ref: count.ref, agg: "count" } });
                else update({ measure: { ref: parseRef(v)!, agg: "sum" } });
              }}
            >
              <optgroup label="Conteo">
                {countOptions.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
              {measures.length > 0 && (
                <optgroup label="Medidas numéricas">
                  {measures.map((m) => (
                    <option key={refKey(m.ref)} value={refKey(m.ref)}>
                      {m.label}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {!isCount && (
              <div className="mt-2">
                <select
                  className={fieldClass}
                  value={w.measure.agg}
                  onChange={(e) =>
                    update({ measure: { ...w.measure, agg: e.target.value as Aggregation } })
                  }
                >
                  {AGGS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {!isKpi && (
            <>
              <div>
                <Label>Agrupar por (dimensión)</Label>
                <select
                  className={fieldClass}
                  value={refKey(w.dimension)}
                  onChange={(e) => update({ dimension: parseRef(e.target.value) })}
                >
                  <option value="">— elige una —</option>
                  {dimensions.map((d) => (
                    <option key={refKey(d.ref)} value={refKey(d.ref)}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              {w.chart !== "donut" && (
                <div>
                  <Label>Desglose / detalle (opcional)</Label>
                  <select
                    className={fieldClass}
                    value={refKey(w.breakdown)}
                    onChange={(e) => update({ breakdown: parseRef(e.target.value) })}
                  >
                    <option value="">— ninguno —</option>
                    {dimensions.map((d) => (
                      <option key={refKey(d.ref)} value={refKey(d.ref)}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] leading-snug text-ink/40">
                    Ej. agrupa por Business Unit y desglosa por Location.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex gap-2 border-t border-line px-5 py-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-line bg-surface py-2.5 text-[13px] font-medium text-ink/70 transition hover:border-ink/30"
          >
            Cancelar
          </button>
          <button
            onClick={save}
            disabled={!isKpi && !w.dimension}
            className="flex-1 rounded-lg bg-accent py-2.5 text-[13px] font-medium text-white transition hover:bg-accent-ink disabled:opacity-40"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
