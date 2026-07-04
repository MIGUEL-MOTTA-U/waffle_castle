import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { UploadResult } from "../api/types";
import { formatBytes } from "../format";

export default function UploadPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Cargar video · my princess";
  }, []);

  function selectFile(selected: File | null) {
    setFile(selected);
    setSuccess(null);
    setError(null);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped) selectFile(dropped);
  }

  async function upload() {
    if (!file) return;
    setUploading(true);
    setSuccess(null);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await api<UploadResult>("/videos", {
        method: "POST",
        body: formData,
      });
      setSuccess(result);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setError("Solo se aceptan archivos .mp4");
      } else if (err instanceof ApiError && err.status === 409) {
        setError("Ya existe un archivo con ese nombre en el watchfolder");
      } else {
        setError((err as Error).message);
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>Cargar video</h1>
        <p>Sube un archivo .mp4 al watchfolder para que el pipeline lo procese.</p>
      </div>

      <div
        className={`dropzone${dragging ? " dragging" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <p>Arrastra un archivo .mp4 aquí o haz clic para seleccionarlo</p>
        <input
          ref={inputRef}
          type="file"
          accept=".mp4"
          style={{ display: "none" }}
          onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
        />
      </div>

      {file && (
        <div className="file-info">
          <span>
            <strong>{file.name}</strong> · {formatBytes(file.size)}
          </span>
          <button className="btn btn-primary" disabled={uploading} onClick={upload}>
            {uploading ? "Subiendo…" : "Subir al pipeline"}
          </button>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success.detail} <Link to="/">Ver assets</Link>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
    </>
  );
}
