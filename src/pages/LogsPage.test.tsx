import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import LogsPage from "./LogsPage";
import { api } from "../api/client";
import { makeLog, makePage } from "../test/fixtures";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

function renderPage() {
  return render(
    <MemoryRouter>
      <LogsPage />
    </MemoryRouter>,
  );
}

describe("LogsPage", () => {
  beforeEach(() => {
    apiMock.mockReset();
  });

  it("consulta el feed global con 20 por página y enlaza a los assets", async () => {
    apiMock.mockResolvedValue(makePage([makeLog({ asset_id: "abc-123" })]));
    renderPage();

    expect(await screen.findByText("transcription")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/logs?page=1&size=20");
    expect(screen.getByRole("link", { name: "abc-123" })).toHaveAttribute(
      "href",
      "/assets/abc-123",
    );
    expect(document.title).toBe("Trazabilidad · my princess");
  });

  it("pagina el feed", async () => {
    apiMock.mockResolvedValue(makePage([makeLog()], { total_pages: 2 }));
    renderPage();
    await screen.findByText("transcription");

    await userEvent.click(screen.getByRole("button", { name: "Siguiente ›" }));
    expect(apiMock).toHaveBeenLastCalledWith("/logs?page=2&size=20");
  });

  it("se auto-refresca cada 10 segundos en la página 1", async () => {
    vi.useFakeTimers();
    apiMock.mockResolvedValue(makePage([makeLog()]));
    renderPage();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(apiMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(apiMock).toHaveBeenCalledTimes(2);
  });

  it("muestra el estado vacío", async () => {
    apiMock.mockResolvedValue(makePage([]));
    renderPage();

    expect(
      await screen.findByText("No hay elementos para mostrar"),
    ).toBeInTheDocument();
  });

  it("muestra el error y permite reintentar", async () => {
    apiMock.mockRejectedValueOnce(new Error("No se pudo conectar con el servidor"));
    apiMock.mockResolvedValueOnce(makePage([makeLog()]));
    renderPage();

    expect(
      await screen.findByText("No se pudo conectar con el servidor"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("transcription")).toBeInTheDocument();
  });
});
