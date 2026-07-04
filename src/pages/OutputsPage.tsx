import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { OutputFile, Page } from "../api/types";
import DataState from "../components/DataState";
import Pagination from "../components/Pagination";
import { formatBytes, formatDate } from "../format";

const PAGE_SIZE = 20;

type Folder = "approved" | "output";

const TABS: { folder: Folder; label: string }[] = [
  { folder: "approved", label: "Aprobados" },
  { folder: "output", label: "Revisión estándar" },
];

interface ModalState {
  filename: string;
  data: unknown;
}

export default function OutputsPage() {
  const [folder, setFolder] = useState<Folder>("approved");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<OutputFile> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modal, setModal] = useState<ModalState | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = "Salidas · my princess";
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<Page<OutputFile>>(`/outputs/${folder}?page=${page}&size=${PAGE_SIZE}`));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [folder, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!modal && !modalError) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModal(null);
        setModalError(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal, modalError]);

  async function openJson(file: OutputFile) {
    setCopied(false);
    setModalError(null);
    try {
      const json = await api<unknown>(`/outputs/${file.folder}/${file.asset_id}`);
      setModal({ filename: file.filename, data: json });
    } catch (err) {
      setModalError((err as Error).message);
    }
  }

  async function copyJson() {
    if (!modal) return;
    await navigator.clipboard.writeText(JSON.stringify(modal.data, null, 2));
    setCopied(true);
  }

  function closeModal() {
    setModal(null);
    setModalError(null);
  }

  return (
    <>
      <div className="page-header">
        <h1>Salidas</h1>
        <p>Archivos JSON generados por el pipeline.</p>
      </div>

      <div className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab.folder}
            className={`tab${folder === tab.folder ? " active" : ""}`}
            onClick={() => {
              setFolder(tab.folder);
              setPage(1);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {modalError && (
        <div className="alert alert-error">{modalError}</div>
      )}

      <DataState
        loading={loading}
        error={error}
        onRetry={load}
        empty={!data || data.items.length === 0}
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Archivo</th>
                <th>Tamaño</th>
                <th>Modificado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((file) => (
                <tr key={`${file.folder}-${file.asset_id}-${file.filename}`}>
                  <td>{file.filename}</td>
                  <td>{formatBytes(file.size_bytes)}</td>
                  <td>{formatDate(file.modified_at)}</td>
                  <td>
                    <button className="btn" onClick={() => openJson(file)}>Ver JSON</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={data?.total_pages ?? 1} onPageChange={setPage} />
      </DataState>

      {modal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <h2>{modal.filename}</h2>
              <div className="modal-actions">
                <button className="btn" onClick={copyJson}>
                  {copied ? "Copiado" : "Copiar"}
                </button>
                <button className="btn" onClick={closeModal}>Cerrar</button>
              </div>
            </div>
            <div className="modal-body">
              <pre>{JSON.stringify(modal.data, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
