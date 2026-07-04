import type {
  AssetDetail,
  AssetSummary,
  OutputFile,
  Page,
  TransformLog,
} from "../api/types";

export function makeAssetSummary(overrides: Partial<AssetSummary> = {}): AssetSummary {
  return {
    id_asset: "asset-1",
    source_path: "/watch/clase01.mp4",
    status: "PENDING_VALIDATION",
    title: "Clase 01",
    confidence_score: 0.92,
    error_code: null,
    retry_count: 0,
    duration_minutes: 14.1,
    intake_date: "2026-07-01T10:00:00Z",
    created_at: "2026-07-01T10:00:00Z",
    updated_at: "2026-07-02T12:00:00Z",
    ...overrides,
  };
}

export function makeAssetDetail(overrides: Partial<AssetDetail> = {}): AssetDetail {
  return {
    ...makeAssetSummary(),
    transcript: "Hola, bienvenidos a la clase.",
    summary_short: "Resumen corto de la clase.",
    summary_long: "Resumen largo y detallado de la clase.",
    tags: ["matemáticas", "álgebra"],
    staff: ["Ana", "Luis"],
    validation_notes: null,
    approved_by: null,
    approved_at: null,
    published_at: null,
    category: "clases",
    file_hash: "abcdef0123456789deadbeef",
    ...overrides,
  };
}

export function makeLog(overrides: Partial<TransformLog> = {}): TransformLog {
  return {
    id_transform_log: "log-1",
    asset_id: "asset-1",
    stage: "transcription",
    status_from: "DETECTED",
    status_to: "TRANSCRIBING",
    intake_date: "2026-07-01T10:00:00Z",
    processing_date: "2026-07-01T10:05:00Z",
    duration_ms: 1200,
    error_detail: null,
    ...overrides,
  };
}

export function makeOutputFile(overrides: Partial<OutputFile> = {}): OutputFile {
  return {
    asset_id: "asset-1",
    folder: "approved",
    filename: "asset-1.json",
    size_bytes: 2048,
    modified_at: "2026-07-02T12:00:00Z",
    ...overrides,
  };
}

export function makePage<T>(items: T[], overrides: Partial<Page<T>> = {}): Page<T> {
  return {
    items,
    page: 1,
    size: items.length,
    total_items: items.length,
    total_pages: 1,
    ...overrides,
  };
}
