# waffle_castle

Frontend de **my_princess**, el pipeline que documenta videos
automáticamente (transcripción + metadata vía IA). Esta aplicación
consume la API REST del backend; no contiene lógica de procesamiento.

## Requisitos

- Node.js 18+ (probado con Node 22).
- pnpm 9+ (probado con pnpm 11).
- El backend de `my_princess` corriendo (por defecto en
  `http://localhost:8000`).

## Configuración

La URL del API se lee de la variable `VITE_API_BASE_URL`. Copia el
ejemplo y ajústala si tu backend corre en otro host o puerto:

```powershell
copy .env.example .env
```

Contenido de `.env`:

```
VITE_API_BASE_URL=http://localhost:8000
```

Tras cambiar `.env` hay que reiniciar el dev server.

## Comandos

```powershell
pnpm install     # instalar dependencias
pnpm dev         # dev server en http://localhost:5173
pnpm build       # compilación de producción (incluye chequeo de TypeScript)
pnpm test        # ejecutar la suite de tests una vez
pnpm test:watch  # tests en modo watch
pnpm coverage    # tests con reporte de cobertura (umbral mínimo: 85 %)
```

## Tests

La suite usa **Vitest** + **Testing Library** sobre jsdom. Todas las
llamadas HTTP están mockeadas (se reemplaza el módulo `src/api/client`
o el `fetch` global), de modo que los tests no requieren backend ni
dejan procesos corriendo: los intervalos de auto-refresco usan
temporizadores falsos que se restauran al final de cada test y los
componentes se desmontan automáticamente. La cobertura se exige
mediante umbrales del 85 % en líneas, ramas, funciones y sentencias
(configurados en `vitest.config.ts`).

## Vistas

| Ruta | Vista | Descripción |
|---|---|---|
| `/` | Assets | Tabla de assets con filtro por estado, paginación (10 por página) y auto-refresco cada 10 s. Clic en una fila abre el detalle. |
| `/assets/:id` | Detalle del asset | Metadata, transcripción colapsable y línea de tiempo de trazabilidad propia (paginada, 20 por página). |
| `/logs` | Trazabilidad | Feed global de transiciones de estado, más reciente primero, con enlace a cada asset. Auto-refresco cada 10 s en la página 1. |
| `/outputs` | Salidas | Pestañas "Aprobados" (`approved`) y "Revisión estándar" (`output`), con modal "Ver JSON" y botón "Copiar". |
| `/upload` | Cargar video | Zona de arrastrar-y-soltar / selector para subir un `.mp4` al watchfolder. |
| `/config` | Configuración | Umbral de confianza del agente: slider + input sincronizados y guardado vía `PUT /config`. |

La barra lateral muestra un indicador de salud que consulta
`GET /health` cada 15 s (verde "Conectado" / rojo "Sin conexión").

## Stack

- Vite + React 18 + TypeScript (plantilla `react-ts`).
- `react-router-dom` v6.
- CSS plano en `src/styles.css` con variables CSS (sin frameworks).
- `fetch` nativo a través del wrapper `src/api/client.ts`.

## Decisiones no especificadas en el enunciado

- El proyecto vive en la **raíz del repositorio** (no en una subcarpeta
  `frontend/`), por solicitud explícita.
- Se añadió `src/components/Timeline.tsx` para reutilizar la línea de
  tiempo entre el detalle del asset y la trazabilidad global, y
  `src/format.ts` con helpers de formato (fechas, tamaños, porcentajes)
  compartidos por varias páginas.
- El componente `Pagination` se oculta cuando hay una sola página.
- Las fechas se formatean con `toLocaleString("es-CO")`.
- El error 404 del detalle se muestra como "Asset no encontrado"; los
  errores 400/409 de la carga de video usan los mensajes fijos del
  enunciado; cualquier otro error muestra el `detail` del backend o
  "Solicitud inválida" para 422.
