"use client";

import { useRef, useState } from "react";
import type { Column, Dataset, Relationship } from "@/lib/types";
import {
  IconCalendar,
  IconHash,
  IconLink,
  IconText,
  IconUpload,
} from "./icons";

function TypeIcon({ type }: { type: Column["type"] }) {
  const cls = "h-3.5 w-3.5 text-ink/35";
  if (type === "number") return <IconHash className={cls} />;
  if (type === "date") return <IconCalendar className={cls} />;
  return <IconText className={cls} />;
}

function ColumnChip({ col }: { col: Column }) {
  const isMeasure = col.role === "measure";
  return (
    <div
      className={`group flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[12px] ${
        isMeasure
          ? "border-accent/20 bg-accent-soft text-accent-ink"
          : "border-line bg-surface text-ink/80"
      }`}
      title={`${col.name} · ${col.role === "measure" ? "medida" : "dimensión"} · ${col.cardinality} valores`}
    >
      <TypeIcon type={col.type} />
      <span className="truncate max-w-[140px]">{col.name}</span>
    </div>
  );
}

function DatasetCard({ ds }: { ds: Dataset }) {
  const dims = ds.columns.filter((c) => c.role === "dimension");
  const meas = ds.columns.filter((c) => c.role === "measure");
  return (
    <div className="rounded-xl border border-line bg-surface p-3 shadow-card">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-[13px] font-semibold tracking-tight">{ds.name}</h3>
        <span className="nums text-[11px] text-ink/40">{ds.rows.length} filas</span>
      </div>
      {dims.length > 0 && (
        <>
          <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-ink/35">
            Dimensiones
          </p>
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {dims.map((c) => (
              <ColumnChip key={c.name} col={c} />
            ))}
          </div>
        </>
      )}
      {meas.length > 0 && (
        <>
          <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-ink/35">
            Medidas
          </p>
          <div className="flex flex-wrap gap-1.5">
            {meas.map((c) => (
              <ColumnChip key={c.name} col={c} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function DataPanel({
  datasets,
  relationships,
  pendingRels,
  onUpload,
  onLoadSample,
  onConfirmRelationship,
  onReset,
}: {
  datasets: Dataset[];
  relationships: Relationship[];
  pendingRels: Relationship[];
  onUpload: (files: FileList) => void;
  onLoadSample: () => void;
  onConfirmRelationship: (rel: Relationship) => void;
  onReset: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const nameOf = (id: string) => datasets.find((d) => d.id === id)?.name ?? "?";

  return (
    <aside className="flex h-full w-[320px] shrink-0 flex-col border-r border-line bg-canvas">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded-md bg-ink" />
          <span className="text-[15px] font-semibold tracking-tight">mydash</span>
        </div>
        {datasets.length > 0 && (
          <button
            onClick={onReset}
            className="text-[11px] text-ink/40 transition hover:text-ink"
          >
            Reiniciar
          </button>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 pb-6">
        {/* Upload */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (e.dataTransfer.files.length) onUpload(e.dataTransfer.files);
          }}
          onClick={() => fileRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-6 text-center transition ${
            drag ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-ink/20"
          }`}
        >
          <IconUpload className="h-5 w-5 text-ink/40" />
          <p className="text-[12px] font-medium">Arrastra Excel o CSV</p>
          <p className="text-[11px] text-ink/40">o haz clic para elegir</p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            multiple
            hidden
            onChange={(e) => e.target.files && onUpload(e.target.files)}
          />
        </div>

        {datasets.length === 0 && (
          <button
            onClick={onLoadSample}
            className="w-full rounded-xl bg-ink px-4 py-2.5 text-[12px] font-medium text-white transition hover:bg-ink/90"
          >
            Cargar datos de ejemplo
          </button>
        )}

        {/* Relationship suggestions */}
        {pendingRels.map((rel) => (
          <div
            key={rel.id}
            className="rounded-xl border border-accent/25 bg-accent-soft p-3"
          >
            <div className="mb-1.5 flex items-center gap-1.5 text-accent-ink">
              <IconLink className="h-4 w-4" />
              <span className="text-[12px] font-semibold">Conexión detectada</span>
            </div>
            <p className="mb-2.5 text-[12px] leading-snug text-ink/70">
              <b>{nameOf(rel.leftDatasetId)}</b> y <b>{nameOf(rel.rightDatasetId)}</b>{" "}
              comparten <b>{rel.leftColumn}</b>. ¿Los conecto?
            </p>
            <button
              onClick={() => onConfirmRelationship(rel)}
              className="rounded-lg bg-accent px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-accent-ink"
            >
              Conectar
            </button>
          </div>
        ))}

        {/* Active relationships */}
        {relationships.map((rel) => (
          <div
            key={rel.id}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] text-ink/55"
          >
            <IconLink className="h-3.5 w-3.5 text-emerald-500" />
            {nameOf(rel.leftDatasetId)} ↔ {nameOf(rel.rightDatasetId)}
            <span className="ml-auto text-ink/30">{rel.leftColumn}</span>
          </div>
        ))}

        {datasets.map((ds) => (
          <DatasetCard key={ds.id} ds={ds} />
        ))}
      </div>
    </aside>
  );
}
