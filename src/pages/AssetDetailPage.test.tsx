import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AssetDetailPage from "./AssetDetailPage";
import { api, ApiError } from "../api/client";
import { makeAssetDetail, makeLog, makePage } from "../test/fixtures";
import type { AssetDetail, Page, TransformLog } from "../api/types";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

function mockEndpoints(detail: AssetDetail, logs: Page<TransformLog>) {
  apiMock.mockImplementation((path) => {
    if (path.includes("/logs")) return Promise.resolve(logs);
    return Promise.resolve(detail);
  });
}

function renderPage(id = "asset-1") {
  return render(
    <MemoryRouter initialEntries={[`/assets/${id}`]}>
      <Routes>
        <Route path="/assets/:id" element={<AssetDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AssetDetailPage", () => {
  beforeEach(() => {
    apiMock.mockReset();
  });

  it("muestra la metadata completa del asset", async () => {
    mockEndpoints(makeAssetDetail(), makePage([makeLog()]));
    renderPage();

    expect(await screen.findByText("Clase 01")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/assets/asset-1");
    expect(screen.getByText("PENDING_VALIDATION")).toBeInTheDocument();
    expect(screen.getByText("Resumen corto de la clase.")).toBeInTheDocument();
    expect(screen.getByText("Resumen largo y detallado de la clase.")).toBeInTheDocument();
    expect(screen.getByText("matemáticas")).toBeInTheDocument();
    expect(screen.getByText("álgebra")).toBeInTheDocument();
    expect(screen.getByText("Ana, Luis")).toBeInTheDocument();
    expect(screen.getByText("92 %")).toBeInTheDocument();
    expect(screen.getByText("14.1 min")).toBeInTheDocument();
    // Hash truncado a 12 caracteres
    expect(screen.getByText("abcdef012345")).toBeInTheDocument();
    expect(document.title).toBe("Detalle del asset · my princess");
  });

  it("muestra la transcripción dentro del colapsable", async () => {
    mockEndpoints(makeAssetDetail(), makePage([makeLog()]));
    renderPage();
    await screen.findByText("Clase 01");

    expect(screen.getByText("Ver transcripción")).toBeInTheDocument();
    expect(screen.getByText("Hola, bienvenidos a la clase.")).toBeInTheDocument();
  });

  it("muestra guiones para los campos opcionales vacíos", async () => {
    mockEndpoints(
      makeAssetDetail({
        title: null,
        summary_short: null,
        summary_long: null,
        tags: null,
        staff: [],
        confidence_score: null,
        duration_minutes: null,
        file_hash: null,
        transcript: null,
      }),
      makePage([]),
    );
    renderPage();

    // Fallback al nombre de archivo cuando no hay título
    expect(await screen.findByText("clase01.mp4")).toBeInTheDocument();
    expect(screen.getAllByText("—")).toHaveLength(7);
    expect(screen.getByText("Sin transcripción disponible.")).toBeInTheDocument();
  });

  it("muestra las notas de validación y el código de error si existen", async () => {
    mockEndpoints(
      makeAssetDetail({
        status: "FAILED",
        error_code: "TRANSCRIPTION_ERROR",
        validation_notes: "Requiere revisión manual",
      }),
      makePage([]),
    );
    renderPage();

    expect(await screen.findByText("TRANSCRIPTION_ERROR")).toBeInTheDocument();
    expect(screen.getByText("Requiere revisión manual")).toBeInTheDocument();
  });

  it("muestra la línea de tiempo con paginación propia", async () => {
    mockEndpoints(
      makeAssetDetail(),
      makePage([makeLog()], { total_pages: 2 }),
    );
    renderPage();
    await screen.findByText("transcription");
    expect(apiMock).toHaveBeenCalledWith("/assets/asset-1/logs?page=1&size=20");

    await userEvent.click(screen.getByRole("button", { name: "Siguiente ›" }));
    expect(apiMock).toHaveBeenCalledWith("/assets/asset-1/logs?page=2&size=20");
  });

  it("muestra 'Asset no encontrado' ante un 404", async () => {
    apiMock.mockImplementation((path) => {
      if (path.includes("/logs")) return Promise.resolve(makePage([]));
      return Promise.reject(new ApiError(404, "Asset not found"));
    });
    renderPage("no-existe");

    expect(await screen.findByText("Asset no encontrado")).toBeInTheDocument();
  });

  it("muestra el mensaje del backend en otros errores", async () => {
    apiMock.mockImplementation((path) => {
      if (path.includes("/logs")) return Promise.resolve(makePage([]));
      return Promise.reject(new ApiError(0, "No se pudo conectar con el servidor"));
    });
    renderPage();

    expect(
      await screen.findByText("No se pudo conectar con el servidor"),
    ).toBeInTheDocument();
  });

  it("tiene un enlace para volver al listado", async () => {
    mockEndpoints(makeAssetDetail(), makePage([]));
    renderPage();

    expect(await screen.findByRole("link", { name: "← Volver" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
