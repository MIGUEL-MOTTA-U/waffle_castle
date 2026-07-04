# Instrucción: frontend para la API de my_princess

Eres un ingeniero frontend senior. Vas a construir la interfaz de usuario
de **my_princess**, un pipeline que documenta videos automáticamente
(transcripción + metadata vía IA). El backend **ya existe, funciona y no
debes modificarlo**: es una API REST (FastAPI) documentada más abajo con
su contrato exacto. Tu único trabajo es el frontend.

Sigue este documento al pie de la letra. Si algo no está especificado
aquí, elige la opción más simple y anótala en el README del frontend; no
inventes endpoints, campos ni librerías que no estén listados.

---

## 1. Reglas globales (aplican a todo el proyecto)

1. **Idioma**: toda la UI en **español** (etiquetas, botones, mensajes de
   error, estados vacíos). El código (variables, componentes) en inglés.
2. **Stack exacto — nada más**:
   - Vite + React 18 + TypeScript (plantilla `react-ts`).
   - `react-router-dom` v6 para navegación.
   - CSS plano en un solo archivo global (`src/styles.css`) con variables
     CSS. **Prohibido**: Tailwind, MUI, styled-components, axios, redux,
     react-query o cualquier otra dependencia no listada.
   - `fetch` nativo para HTTP.
3. **Configuración por entorno**: la URL del API se lee de
   `VITE_API_BASE_URL`. Crear `.env.example` con
   `VITE_API_BASE_URL=http://localhost:8000` y usar
   `import.meta.env.VITE_API_BASE_URL` con ese mismo fallback en código.
   Nunca hardcodear la URL en componentes.
4. **CORS**: el backend ya responde `Access-Control-Allow-Origin: *`, así
   que el frontend se conecta directo, **sin proxy de Vite**. El dev
   server corre en el puerto por defecto (5173). No agregues
   configuración de proxy ni headers especiales.
5. **Estados obligatorios en toda vista que cargue datos**: cargando
   (texto "Cargando…" o spinner CSS), error (mensaje en español +
   botón "Reintentar"), y vacío ("No hay elementos para mostrar").
   Ninguna vista puede quedar en blanco.
6. **Manejo de errores HTTP**: el backend devuelve errores como
   `{"detail": "mensaje"}` (o `{"detail": [...]}` en validaciones 422).
   Mostrar `detail` cuando sea string; para 422 mostrar
   "Solicitud inválida". Para fallos de red: "No se pudo conectar con el
   servidor".
7. Al terminar cada etapa, `npm run build` debe pasar sin errores de
   TypeScript.

---

## 2. Contrato del API (fuente de verdad)

Base: `{VITE_API_BASE_URL}/api/v1`. El backend también sirve Swagger en
`/docs` por si necesitas confirmar algo, pero **este documento es
suficiente y prevalece**.

### 2.1 Envoltura de paginación (todas las listas)

Query params: `page` (1-based, default 1) y `size` (default 20, máx 100).

```json
{ "items": [], "page": 1, "size": 20, "total_items": 0, "total_pages": 0 }
```

### 2.2 Enum de estados del asset (`status`)

`DETECTED`, `DUPLICATE`, `TRANSCRIBING`, `TRANSCRIBED`, `STRUCTURING`,
`PENDING_VALIDATION`, `NEEDS_REVIEW`, `FAILED`.

### 2.3 Endpoints

| Método | Ruta | Query/Body | Respuesta |
|---|---|---|---|
| GET | `/health` | — | `{"status":"ok","database":"up"}` |
| GET | `/assets` | `page`, `size`, `status` (opcional, valor del enum) | `Page<AssetSummary>` |
| GET | `/assets/{id}` | — | `AssetDetail` (404 si no existe) |
| GET | `/assets/{id}/logs` | `page`, `size` | `Page<TransformLog>` (404 si el asset no existe) |
| GET | `/logs` | `page`, `size` | `Page<TransformLog>` (global, más reciente primero) |
| GET | `/outputs/{folder}` | folder ∈ `output` \| `approved`; `page`, `size` | `Page<OutputFile>` |
| GET | `/outputs/{folder}/{asset_id}` | — | JSON de salida del asset (404 si no hay) |
| POST | `/videos` | multipart, campo **`file`** (.mp4) | 201 `{"filename","size_bytes","detail"}`; 400 si no es .mp4; 409 si el nombre ya existe |
| GET | `/config` | — | `{"confidence_threshold":0.8,"source":"env_default"\|"dynamic"}` |
| PUT | `/config` | JSON `{"confidence_threshold": 0.85}` (0–1) | igual que GET; 422 fuera de rango |

### 2.4 Tipos TypeScript (cópialos tal cual en `src/api/types.ts`)

```ts
export type AssetStatus =
  | "DETECTED" | "DUPLICATE" | "TRANSCRIBING" | "TRANSCRIBED"
  | "STRUCTURING" | "PENDING_VALIDATION" | "NEEDS_REVIEW" | "FAILED";

export interface Page<T> {
  items: T[]; page: number; size: number;
  total_items: number; total_pages: number;
}

export interface AssetSummary {
  id_asset: string; source_path: string; status: AssetStatus;
  title: string | null; confidence_score: number | null;
  error_code: string | null; retry_count: number;
  duration_minutes: number | null;
  intake_date: string; created_at: string; updated_at: string;
}

export interface AssetDetail extends AssetSummary {
  transcript: string | null; summary_short: string | null;
  summary_long: string | null; tags: string[] | null;
  staff: string[] | null; validation_notes: string | null;
  approved_by: string | null; approved_at: string | null;
  published_at: string | null; category: string | null;
  file_hash: string | null;
}

export interface TransformLog {
  id_transform_log: string; asset_id: string; stage: string;
  status_from: AssetStatus | null; status_to: AssetStatus;
  intake_date: string; processing_date: string;
  duration_ms: number | null; error_detail: string | null;
}

export interface OutputFile {
  asset_id: string; folder: "output" | "approved";
  filename: string; size_bytes: number; modified_at: string;
}

export interface AgentConfig {
  confidence_threshold: number; source: "dynamic" | "env_default";
}

export interface UploadResult {
  filename: string; size_bytes: number; detail: string;
}
```

---

## 3. Diseño visual (elegante, moderno, minimalista)

Tema claro único, sin dark mode. Define estas variables en `:root` de
`src/styles.css` y úsalas en todo:

```css
:root {
  --bg: #fafaf9;          /* fondo general */
  --surface: #ffffff;     /* tarjetas y tablas */
  --border: #e7e5e4;
  --text: #1c1917;
  --text-muted: #78716c;
  --accent: #4f46e5;      /* índigo: botones y enlaces */
  --accent-soft: #eef2ff; /* fondos de acento */
  --radius: 10px;
  --shadow: 0 1px 3px rgb(0 0 0 / 0.06);
  --font: ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
}
```

- Tipografía del sistema (no cargar fuentes externas). Títulos 600,
  cuerpo 400, tamaño base 15px, interlineado cómodo.
- Layout: barra lateral izquierda fija de 220px con la navegación y el
  indicador de salud; contenido a la derecha con `max-width: 1100px`,
  padding generoso (32px). En pantallas < 800px la barra pasa arriba.
- Tarjetas y tablas sobre `--surface` con `--radius`, `--border` y
  `--shadow`. Sin bordes dobles ni sombras fuertes.
- **Badges de estado** (pastilla redondeada, texto 12px 600). Colores:
  `PENDING_VALIDATION` verde (#16a34a sobre #f0fdf4), `FAILED` rojo
  (#dc2626 / #fef2f2), `NEEDS_REVIEW` ámbar (#d97706 / #fffbeb),
  `DUPLICATE` gris (#57534e / #f5f5f4), estados intermedios
  (`DETECTED`, `TRANSCRIBING`, `TRANSCRIBED`, `STRUCTURING`) azul
  (#2563eb / #eff6ff).
- Nada de emojis en la UI; iconos solo si son SVG inline simples
  (opcional).

---

## 4. Estructura de archivos objetivo

```
frontend/
  .env.example
  index.html
  package.json
  src/
    main.tsx            # router + layout
    styles.css          # todo el CSS
    api/
      client.ts         # fetch wrapper (baseURL, errores, JSON)
      types.ts          # tipos de la sección 2.4
    components/
      Layout.tsx        # sidebar + <Outlet/>
      StatusBadge.tsx
      Pagination.tsx    # ‹ anterior | página X de Y | siguiente ›
      DataState.tsx     # cargando / error / vacío reutilizable
    pages/
      AssetsPage.tsx
      AssetDetailPage.tsx
      LogsPage.tsx
      OutputsPage.tsx
      UploadPage.tsx
      ConfigPage.tsx
```

`api/client.ts` expone una función `api<T>(path, options?)` que antepone
`{VITE_API_BASE_URL}/api/v1`, hace `fetch`, lanza un `Error` con el
`detail` del backend si `!response.ok`, y devuelve `response.json()`
tipado. Todas las páginas la usan; ningún componente llama a `fetch`
directamente.

---

## 5. Etapas, entregables y verificación

Implementa en este orden. No pases a la siguiente etapa sin cumplir los
criterios de la actual.

### Etapa 0 — Scaffolding y conexión
**Hacer**: crear el proyecto (`npm create vite@latest frontend -- --template react-ts`),
instalar `react-router-dom`, crear `.env.example` y `.env`, `styles.css`
con los tokens de la sección 3, `api/client.ts` y `api/types.ts`.
**Verificar**:
- [ ] `npm run dev` levanta en 5173 sin errores.
- [ ] `npm run build` pasa.
- [ ] `client.ts` lee `VITE_API_BASE_URL` (probar cambiándola a un puerto
      falso: la app debe mostrar error de conexión, no romperse).

### Etapa 1 — Layout y salud
**Hacer**: `Layout.tsx` con sidebar (título "my princess", enlaces:
Assets, Trazabilidad, Salidas, Cargar video, Configuración) y en el pie
de la sidebar un punto de estado que consulta `GET /health` cada 15 s:
verde + "Conectado" si `status === "ok"`, rojo + "Sin conexión" si falla.
Rutas: `/` → AssetsPage, `/assets/:id`, `/logs`, `/outputs`, `/upload`,
`/config`.
**Verificar**:
- [ ] Navegación entre las 5 secciones sin recarga de página.
- [ ] Con el backend apagado, el indicador pasa a rojo y la app sigue viva.

### Etapa 2 — Listado de assets (página principal)
**Hacer**: tabla con columnas: Título (o nombre del archivo de
`source_path` si `title` es null), Estado (badge), Confianza (formato
`92 %`, `—` si null), Duración (`14.1 min`, `—` si null), Actualizado
(fecha local legible). Filtro por estado (select con "Todos" + los 8
estados). Paginación con el componente `Pagination` (size fijo 10).
Clic en una fila navega a `/assets/{id}`. Auto-refresco cada 10 s
(manteniendo página y filtro).
**Verificar**:
- [ ] Con el backend corriendo se ven los assets reales.
- [ ] Filtrar por `FAILED` muestra solo fallidos y resetea a página 1.
- [ ] Paginación deshabilita "anterior" en la página 1 y "siguiente" en la última.
- [ ] Estados cargando/vacío/error visibles cuando aplica.

### Etapa 3 — Detalle del asset + trazabilidad propia
**Hacer**: `/assets/:id` con: encabezado (título, badge de estado,
`validation_notes` si existe, `error_code` en rojo si existe); tarjeta de
metadata (resumen corto y largo, tags como chips, staff, confianza,
duración, hash truncado a 12 caracteres); transcripción completa en un
`<details>` colapsable ("Ver transcripción"); y línea de tiempo vertical
con `GET /assets/{id}/logs` (cada entrada: `stage`,
`status_from → status_to` con badges, fecha, `duration_ms` si existe,
`error_detail` en rojo si existe). Botón "← Volver".
**Verificar**:
- [ ] Un id inexistente muestra "Asset no encontrado" (404 manejado).
- [ ] La línea de tiempo muestra las transiciones en orden y pagina si hay más de 20.

### Etapa 4 — Trazabilidad global
**Hacer**: `/logs` con el mismo componente visual de línea de tiempo pero
alimentado por `GET /logs` (paginado, 20 por página); cada entrada enlaza
al asset (`/assets/{asset_id}`). Auto-refresco cada 10 s en la página 1.
**Verificar**:
- [ ] El feed muestra lo más reciente primero y los enlaces funcionan.

### Etapa 5 — Salidas
**Hacer**: `/outputs` con dos pestañas ("Aprobados" → `approved`,
"Revisión estándar" → `output`). Cada pestaña lista `filename`, tamaño
legible (KB/MB) y fecha, paginado. Botón "Ver JSON" por fila que abre un
modal con el contenido de `GET /outputs/{folder}/{asset_id}` formateado
(`<pre>` con `JSON.stringify(data, null, 2)`) y botón "Copiar".
**Verificar**:
- [ ] Las dos pestañas consultan carpetas distintas.
- [ ] El modal muestra el JSON real y se cierra con Escape o clic fuera.

### Etapa 6 — Carga de videos
**Hacer**: `/upload` con zona de arrastrar-y-soltar + input de archivo
(accept=".mp4"). Al seleccionar: mostrar nombre y tamaño, botón
"Subir al pipeline". Durante la subida, botón deshabilitado con
"Subiendo…". Éxito (201): mensaje verde con el `detail` del backend y
enlace "Ver assets". Error 400: "Solo se aceptan archivos .mp4".
Error 409: "Ya existe un archivo con ese nombre en el watchfolder".
**Verificar**:
- [ ] Subir un .mp4 real termina en 201 y el archivo aparece luego en Assets.
- [ ] Subir un .txt muestra el error 400 sin romper la vista.
- [ ] Subir dos veces el mismo nombre muestra el error 409.

### Etapa 7 — Configuración del agente
**Hacer**: `/config` con una tarjeta que muestra el umbral actual como
porcentaje grande, una etiqueta "configurado por API" (`dynamic`) o
"valor por defecto" (`env_default`), un slider 0–100 % (paso 1) + input
numérico sincronizados, y botón "Guardar" que hace `PUT /config` con el
valor /100. Tras guardar: recargar y mostrar "Umbral actualizado".
Incluir un párrafo explicativo: "Los assets cuya confianza iguale o
supere este umbral se enrutan a la carpeta de aprobados".
**Verificar**:
- [ ] Guardar 90 % → `GET /config` devuelve `0.9` y `source: "dynamic"`.
- [ ] El slider y el input se mantienen sincronizados.

### Etapa 8 — Pulido final
**Hacer**: repasar los 3 estados en todas las vistas; títulos de pestaña
(`document.title`) por página; `README.md` del frontend con requisitos,
`.env`, comandos (`npm install`, `npm run dev`, `npm run build`) y la
tabla de vistas; verificación final completa.
**Verificar**:
- [ ] `npm run build` sin errores ni warnings de TypeScript.
- [ ] Flujo completo real: subir video → verlo en Assets como DETECTED →
      seguir su trazabilidad → verlo llegar a PENDING_VALIDATION → abrir
      su JSON en Salidas.
- [ ] Cambiar `VITE_API_BASE_URL` en `.env` y confirmar que la app apunta
      al nuevo host tras reiniciar el dev server.

---

## 6. Cómo probar contra el backend real

```powershell
# en el repo del backend (my_princess):
docker compose up -d                                              # MongoDB
python -m my_princess.main                                        # pipeline (terminal 1)
uvicorn my_princess.api.app:create_app --factory --port 8000      # API (terminal 2)
# Swagger de referencia: http://localhost:8000/docs
```

El frontend vive en una carpeta `frontend/` independiente y solo habla
con `http://localhost:8000`. No toques nada del backend.
