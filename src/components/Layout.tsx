import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { api } from "../api/client";

const LINKS = [
  { to: "/", label: "Assets" },
  { to: "/logs", label: "Trazabilidad" },
  { to: "/outputs", label: "Salidas" },
  { to: "/upload", label: "Cargar video" },
  { to: "/config", label: "Configuración" },
];

export default function Layout() {
  const [healthy, setHealthy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const health = await api<{ status: string; database: string }>("/health");
        if (!cancelled) setHealthy(health.status === "ok");
      } catch {
        if (!cancelled) setHealthy(false);
      }
    }

    check();
    const interval = setInterval(check, 15_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">my princess</h1>
        <nav>
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="health">
          <span className={`health-dot ${healthy ? "up" : "down"}`} />
          {healthy ? "Conectado" : "Sin conexión"}
        </div>
      </aside>
      <main className="content">
        <div className="content-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
