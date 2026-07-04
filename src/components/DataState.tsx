import type { ReactNode } from "react";

interface DataStateProps {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  empty: boolean;
  emptyMessage?: string;
  children: ReactNode;
}

export default function DataState({
  loading,
  error,
  onRetry,
  empty,
  emptyMessage = "No hay elementos para mostrar",
  children,
}: DataStateProps) {
  if (loading) {
    return (
      <div className="data-state">
        <div className="spinner" />
        <div>Cargando…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="data-state">
        <div className="error-text">{error}</div>
        <button className="btn" onClick={onRetry}>Reintentar</button>
      </div>
    );
  }

  if (empty) {
    return <div className="data-state">{emptyMessage}</div>;
  }

  return <>{children}</>;
}
