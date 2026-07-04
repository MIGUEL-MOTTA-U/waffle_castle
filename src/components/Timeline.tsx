import { Link } from "react-router-dom";
import type { TransformLog } from "../api/types";
import StatusBadge from "./StatusBadge";
import { formatDate } from "../format";

interface TimelineProps {
  logs: TransformLog[];
  /** Si es true, cada entrada enlaza al asset correspondiente. */
  linkToAsset?: boolean;
}

export default function Timeline({ logs, linkToAsset = false }: TimelineProps) {
  return (
    <ul className="timeline">
      {logs.map((log) => (
        <li key={log.id_transform_log} className="timeline-item">
          <div>
            <span className="timeline-stage">{log.stage}</span>
            {linkToAsset && (
              <Link to={`/assets/${log.asset_id}`}>{log.asset_id}</Link>
            )}
          </div>
          <div className="timeline-transition">
            {log.status_from ? <StatusBadge status={log.status_from} /> : <span className="badge badge-gray">—</span>}
            <span>→</span>
            <StatusBadge status={log.status_to} />
          </div>
          <div className="timeline-meta">
            {formatDate(log.processing_date)}
            {log.duration_ms !== null && ` · ${log.duration_ms} ms`}
          </div>
          {log.error_detail && (
            <div className="timeline-error">{log.error_detail}</div>
          )}
        </li>
      ))}
    </ul>
  );
}
