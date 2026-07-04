import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import { api } from "../api/client";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<div>página de inicio</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

async function flushEffects() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

describe("Layout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    apiMock.mockReset();
  });

  it("muestra el título y los enlaces de navegación", async () => {
    apiMock.mockResolvedValue({ status: "ok", database: "up" });
    renderLayout();
    await flushEffects();

    expect(screen.getByText("my princess")).toBeInTheDocument();
    for (const label of ["Assets", "Trazabilidad", "Salidas", "Cargar video", "Configuración"]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByText("página de inicio")).toBeInTheDocument();
  });

  it("muestra 'Conectado' cuando /health responde ok", async () => {
    apiMock.mockResolvedValue({ status: "ok", database: "up" });
    renderLayout();
    await flushEffects();

    expect(apiMock).toHaveBeenCalledWith("/health");
    expect(screen.getByText("Conectado")).toBeInTheDocument();
  });

  it("muestra 'Sin conexión' cuando /health falla", async () => {
    apiMock.mockRejectedValue(new Error("No se pudo conectar con el servidor"));
    renderLayout();
    await flushEffects();

    expect(screen.getByText("Sin conexión")).toBeInTheDocument();
  });

  it("vuelve a consultar la salud cada 15 segundos y refleja el cambio", async () => {
    apiMock.mockResolvedValueOnce({ status: "ok", database: "up" });
    renderLayout();
    await flushEffects();
    expect(screen.getByText("Conectado")).toBeInTheDocument();

    apiMock.mockRejectedValueOnce(new Error("caído"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });

    expect(apiMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Sin conexión")).toBeInTheDocument();
  });

  it("limpia el intervalo de salud al desmontar", async () => {
    apiMock.mockResolvedValue({ status: "ok", database: "up" });
    const { unmount } = renderLayout();
    await flushEffects();
    expect(apiMock).toHaveBeenCalledTimes(1);

    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(apiMock).toHaveBeenCalledTimes(1);
  });
});
