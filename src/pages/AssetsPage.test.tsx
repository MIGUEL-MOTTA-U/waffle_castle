import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AssetsPage from "./AssetsPage";
import { api } from "../api/client";
import { makeAssetSummary, makePage } from "../test/fixtures";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<AssetsPage />} />
        <Route path="/assets/:id" element={<div>detalle del asset</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AssetsPage", () => {
  beforeEach(() => {
    apiMock.mockReset();
  });

  it("consulta la primera página con size 10 y muestra los assets", async () => {
    apiMock.mockResolvedValue(
      makePage([
        makeAssetSummary(),
        makeAssetSummary({
          id_asset: "asset-2",
          title: null,
          source_path: "/watch/sin-titulo.mp4",
          status: "FAILED",
          confidence_score: null,
          duration_minutes: null,
        }),
      ]),
    );
    renderPage();

    expect(await screen.findByText("Clase 01")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/assets?page=1&size=10");
    // Fallback al nombre del archivo cuando title es null
    expect(screen.getByText("sin-titulo.mp4")).toBeInTheDocument();
    // Confianza y duración null se muestran como guion
    expect(screen.getByText("92 %")).toBeInTheDocument();
    expect(screen.getByText("14.1 min")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(2);
    expect(document.title).toBe("Assets · my princess");
  });

  it("filtra por estado y reinicia a la página 1", async () => {
    apiMock.mockResolvedValue(
      makePage([makeAssetSummary()], { total_pages: 3 }),
    );
    renderPage();
    await screen.findByText("Clase 01");

    await userEvent.click(screen.getByRole("button", { name: "Siguiente ›" }));
    expect(apiMock).toHaveBeenLastCalledWith("/assets?page=2&size=10");

    await userEvent.selectOptions(screen.getByLabelText("Estado:"), "FAILED");
    expect(apiMock).toHaveBeenLastCalledWith("/assets?page=1&size=10&status=FAILED");
  });

  it("muestra el estado vacío cuando no hay assets", async () => {
    apiMock.mockResolvedValue(makePage([]));
    renderPage();

    expect(
      await screen.findByText("No hay elementos para mostrar"),
    ).toBeInTheDocument();
  });

  it("muestra el error y permite reintentar", async () => {
    apiMock.mockRejectedValueOnce(new Error("No se pudo conectar con el servidor"));
    apiMock.mockResolvedValueOnce(makePage([makeAssetSummary()]));
    renderPage();

    expect(
      await screen.findByText("No se pudo conectar con el servidor"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Clase 01")).toBeInTheDocument();
  });

  it("navega al detalle al hacer clic en una fila", async () => {
    apiMock.mockResolvedValue(makePage([makeAssetSummary()]));
    renderPage();

    await userEvent.click(await screen.findByText("Clase 01"));
    expect(screen.getByText("detalle del asset")).toBeInTheDocument();
  });

  it("se auto-refresca cada 10 segundos conservando página y filtro", async () => {
    vi.useFakeTimers();
    apiMock.mockResolvedValue(makePage([makeAssetSummary()]));
    renderPage();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(apiMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(apiMock).toHaveBeenCalledTimes(2);
    expect(apiMock).toHaveBeenLastCalledWith("/assets?page=1&size=10");
    // El refresco silencioso no muestra el spinner de carga
    expect(screen.queryByText("Cargando…")).not.toBeInTheDocument();
  });

  it("detiene el auto-refresco al desmontar", async () => {
    vi.useFakeTimers();
    apiMock.mockResolvedValue(makePage([makeAssetSummary()]));
    const { unmount } = renderPage();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(apiMock).toHaveBeenCalledTimes(1);
  });
});
