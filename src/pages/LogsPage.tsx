import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { Page, TransformLog } from "../api/types";
import DataState from "../components/DataState";
import Pagination from "../components/Pagination";
import Timeline from "../components/Timeline";

const PAGE_SIZE = 20;

export default function LogsPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<TransformLog> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Trazabilidad · my princess";
  }, []);

  const load = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) {
      setLoading(true);
      setError(null);
    }
    try {
      const result = await api<Page<TransformLog>>(`/logs?page=${page}&size=${PAGE_SIZE}`);
      setData(result);
      setError(null);
    } catch (err) {
      if (showSpinner) setError((err as Error).message);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load(true);
    if (page !== 1) return;
    const interval = setInterval(() => load(false), 10_000);
    return () => clearInterval(interval);
  }, [load, page]);

  return (
    <>
      <div className="page-header">
        <h1>Trazabilidad</h1>
        <p>Transiciones de estado de todos los assets, de más reciente a más antigua.</p>
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={() => load(true)}
        empty={!data || data.items.length === 0}
      >
        {data && (
          <div className="card">
            <Timeline logs={data.items} linkToAsset />
            <Pagination page={page} totalPages={data.total_pages} onPageChange={setPage} />
          </div>
        )}
      </DataState>
    </>
  );
}
