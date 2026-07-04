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
