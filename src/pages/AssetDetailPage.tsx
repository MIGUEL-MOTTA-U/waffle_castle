import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { AssetDetail, Page, TransformLog } from "../api/types";
import DataState from "../components/DataState";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import Timeline from "../components/Timeline";
import { fileNameFromPath, formatConfidence, formatDuration } from "../format";

const LOGS_PAGE_SIZE = 20;

export default function AssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [asset, setAsset] = useState<AssetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [logs, setLogs] = useState<Page<TransformLog> | null>(null);
  const [logsPage, setLogsPage] = useState(1);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Detalle del asset · my princess";
  }, []);

  const loadAsset = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAsset(await api<AssetDetail>(`/assets/${id}`));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError("Asset no encontrado");
      } else {
        setError((err as Error).message);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    setLogsError(null);
    try {
      setLogs(await api<Page<TransformLog>>(`/assets/${id}/logs?page=${logsPage}&size=${LOGS_PAGE_SIZE}`));
    } catch (err) {
      setLogsError((err as Error).message);
    } finally {
      setLogsLoading(false);
    }
  }, [id, logsPage]);

  useEffect(() => { loadAsset(); }, [loadAsset]);
  useEffect(() => { loadLogs(); }, [loadLogs]);

  return (
    <>
      <p><Link to="/">← Volver</Link></p>

      <DataState loading={loading} error={error} onRetry={loadAsset} empty={!asset}>
        {asset && (
          <>
            <div className="page-header">
              <div className="detail-header">
                <h1>{asset.title ?? fileNameFromPath(asset.source_path)}</h1>
                <StatusBadge status={asset.status} />
                {asset.error_code && (
                  <span className="error-code">{asset.error_code}</span>
                )}
              </div>
              {asset.validation_notes && <p>{asset.validation_notes}</p>}
            </div>

            <div className="card">
              <h2>Metadata</h2>
              <div className="meta-grid">
                <div className="meta-item">
                  <div className="meta-label">Resumen corto</div>
                  <div className="meta-value">{asset.summary_short ?? "—"}</div>
                </div>
                <div className="meta-item">
                  <div className="meta-label">Resumen largo</div>
                  <div className="meta-value">{asset.summary_long ?? "—"}</div>
                </div>
                <div className="meta-item">
                  <div className="meta-label">Tags</div>
                  <div className="meta-value">
                    {asset.tags && asset.tags.length > 0 ? (
                      <div className="chips">
                        {asset.tags.map((tag) => <span key={tag} className="chip">{tag}</span>)}
                      </div>
                    ) : "—"}
                  </div>
                </div>
                <div className="meta-item">
                  <div className="meta-label">Staff</div>
                  <div className="meta-value">
                    {asset.staff && asset.staff.length > 0 ? asset.staff.join(", ") : "—"}
                  </div>
                </div>
                <div className="meta-item">
                  <div className="meta-label">Confianza</div>
                  <div className="meta-value">{formatConfidence(asset.confidence_score)}</div>
                </div>
                <div className="meta-item">
                  <div className="meta-label">Duración</div>
                  <div className="meta-value">{formatDuration(asset.duration_minutes)}</div>
                </div>
                <div className="meta-item">
                  <div className="meta-label">Hash</div>
                  <div className="meta-value">
                    {asset.file_hash ? asset.file_hash.slice(0, 12) : "—"}
                  </div>
                </div>
              </div>
            </div>

            <details className="transcript">
              <summary>Ver transcripción</summary>
              <pre>{asset.transcript ?? "Sin transcripción disponible."}</pre>
            </details>

            <div className="card">
              <h2>Trazabilidad</h2>
              <DataState
                loading={logsLoading}
                error={logsError}
                onRetry={loadLogs}
                empty={!logs || logs.items.length === 0}
              >
                {logs && (
                  <>
                    <Timeline logs={logs.items} />
                    <Pagination
                      page={logsPage}
                      totalPages={logs.total_pages}
                      onPageChange={setLogsPage}
                    />
                  </>
                )}
              </DataState>
            </div>
          </>
        )}
      </DataState>
    </>
  );
}
