import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { AssetStatus, AssetSummary, Page } from "../api/types";
import DataState from "../components/DataState";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { fileNameFromPath, formatConfidence, formatDate, formatDuration } from "../format";

const PAGE_SIZE = 10;

const STATUSES: AssetStatus[] = [
  "DETECTED", "DUPLICATE", "TRANSCRIBING", "TRANSCRIBED",
  "STRUCTURING", "PENDING_VALIDATION", "NEEDS_REVIEW", "FAILED",
];

export default function AssetsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<AssetStatus | "">("");
  const [data, setData] = useState<Page<AssetSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Assets · my princess";
  }, []);

  const load = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) {
      setLoading(true);
      setError(null);
    }
    try {
      const params = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
      if (statusFilter) params.set("status", statusFilter);
      const result = await api<Page<AssetSummary>>(`/assets?${params}`);
      setData(result);
      setError(null);
    } catch (err) {
      if (showSpinner) setError((err as Error).message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load(true);
    const interval = setInterval(() => load(false), 10_000);
    return () => clearInterval(interval);
  }, [load]);

  return (
    <>
      <div className="page-header">
        <h1>Assets</h1>
        <p>Videos detectados por el pipeline y su estado de procesamiento.</p>
      </div>

      <div className="toolbar">
        <label htmlFor="status-filter">Estado:</label>
        <select
          id="status-filter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as AssetStatus | "");
            setPage(1);
          }}
        >
          <option value="">Todos</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={() => load(true)}
        empty={!data || data.items.length === 0}
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Estado</th>
                <th>Confianza</th>
                <th>Duración</th>
                <th>Actualizado</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((asset) => (
                <tr
                  key={asset.id_asset}
                  className="clickable"
                  onClick={() => navigate(`/assets/${asset.id_asset}`)}
                >
                  <td>{asset.title ?? fileNameFromPath(asset.source_path)}</td>
                  <td><StatusBadge status={asset.status} /></td>
                  <td>{formatConfidence(asset.confidence_score)}</td>
                  <td>{formatDuration(asset.duration_minutes)}</td>
                  <td>{formatDate(asset.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={data?.total_pages ?? 1}
          onPageChange={setPage}
        />
      </DataState>
    </>
  );
}
