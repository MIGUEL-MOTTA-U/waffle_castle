import type { AssetStatus } from "../api/types";

const COLOR_BY_STATUS: Record<AssetStatus, string> = {
  PENDING_VALIDATION: "badge-green",
  FAILED: "badge-red",
  NEEDS_REVIEW: "badge-amber",
  DUPLICATE: "badge-gray",
  DETECTED: "badge-blue",
  TRANSCRIBING: "badge-blue",
  TRANSCRIBED: "badge-blue",
  STRUCTURING: "badge-blue",
};

export default function StatusBadge({ status }: { status: AssetStatus }) {
  return <span className={`badge ${COLOR_BY_STATUS[status]}`}>{status}</span>;
}
