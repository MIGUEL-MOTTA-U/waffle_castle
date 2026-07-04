import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { AgentConfig } from "../api/types";
import DataState from "../components/DataState";

export default function ConfigPage() {
  const [config, setConfig] = useState<AgentConfig | null>(null);
  const [percent, setPercent] = useState(80);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Configuración · my princess";
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api<AgentConfig>("/config");
      setConfig(result);
      setPercent(Math.round(result.confidence_threshold * 100));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save() {
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      await api<AgentConfig>("/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confidence_threshold: percent / 100 }),
      });
      const result = await api<AgentConfig>("/config");
      setConfig(result);
      setPercent(Math.round(result.confidence_threshold * 100));
      setSaveMessage("Umbral actualizado");
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function onPercentChange(value: number) {
    if (Number.isNaN(value)) return;
    setPercent(Math.min(100, Math.max(0, Math.round(value))));
    setSaveMessage(null);
  }

  return (
    <>
      <div className="page-header">
        <h1>Configuración</h1>
        <p>Umbral de confianza del agente de validación.</p>
      </div>

      <DataState loading={loading} error={error} onRetry={load} empty={!config}>
        {config && (
          <div className="card">
            <div>
              <span className="threshold-value">
                {Math.round(config.confidence_threshold * 100)} %
              </span>
              <span className="threshold-source">
                {config.source === "dynamic" ? "configurado por API" : "valor por defecto"}
              </span>
            </div>

            <div className="threshold-controls">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={percent}
                onChange={(event) => onPercentChange(Number(event.target.value))}
              />
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={percent}
                onChange={(event) => onPercentChange(Number(event.target.value))}
                style={{ width: 80 }}
              />
              <span>%</span>
              <button className="btn btn-primary" disabled={saving} onClick={save}>
                {saving ? "Guardando…" : "Guardar"}
              </button>
            </div>

            {saveMessage && <div className="alert alert-success">{saveMessage}</div>}
            {saveError && <div className="alert alert-error">{saveError}</div>}

            <p className="help-text">
              Los assets cuya confianza iguale o supere este umbral se enrutan
              a la carpeta de aprobados.
            </p>
          </div>
        )}
      </DataState>
    </>
  );
}
