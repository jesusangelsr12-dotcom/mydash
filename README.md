# mydash

Constructor de dashboards **self-service** para gente no técnica. Subes Excel/CSV,
detecta tus columnas, conecta varios archivos por su llave común y armas vistas
eligiendo parámetros — sin escribir una fórmula.

## Idea central

Separación estricta de dos capas:

- **Datos** — los archivos que subes (una sola verdad): columnas tipadas,
  clasificadas como *dimensión* o *medida*, y relaciones entre datasets.
- **Vistas** — cada dashboard es solo un JSON de configuración que *apunta* a los
  datos. Así cada cliente customiza lo suyo sin duplicar ni pisar datos.

## Fase 1 (este repo)

- Ingesta de Excel/CSV (`xlsx`) + datos de ejemplo de RH (empleados + bajas).
- **Detección de esquema** (`src/lib/schema.ts`): tipo y rol por columna.
- **Detección automática de relaciones** (`src/lib/join.ts`): encuentra llaves
  comunes (ej. *Número de Empleado*) y las propone en lenguaje humano.
- **Motor de agregación join-aware** (`src/lib/aggregate.ts`): permite "bajas
  (hecho) por Business Unit (dimensión en otro archivo)". Corre en el navegador
  para datasets ≤50k filas.
- **Builder de dashboard** drag-and-drop (`react-grid-layout`) con gráficas de
  ECharts temadas a mano (`src/lib/chartTheme.ts`).
- Persistencia local en IndexedDB (`src/lib/store.ts`).

## Fase 2 (siguiente)

Multi-tenant real con Supabase (Auth, workspaces, RLS) reemplazando `store.ts`
detrás de la misma interfaz.

## Desarrollo

```bash
npm install --legacy-peer-deps
npm run gen:samples   # regenera public/samples/*.csv
npm run dev           # http://localhost:3000
```

## Stack

Next.js 15 · React 19 · TypeScript · Tailwind · ECharts · IndexedDB.
