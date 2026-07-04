import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import OutputsPage from "./OutputsPage";
import { api } from "../api/client";
import { makeOutputFile, makePage } from "../test/fixtures";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

const JSON_CONTENT = { title: "Clase 01", confidence: 0.92 };
const FORMATTED_JSON = JSON.stringify(JSON_CONTENT, null, 2);

// El texto del <pre> es multilínea; se compara sin normalizar espacios.
function jsonMatcher(_content: string, element: Element | null): boolean {
  return element?.tagName === "PRE" && element.textContent === FORMATTED_JSON;
}

function mockList() {
  apiMock.mockImplementation((path) => {
    if (/\/outputs\/\w+\/.+/.test(path)) return Promise.resolve(JSON_CONTENT);
    return Promise.resolve(makePage([makeOutputFile()]));
  });
}

describe("OutputsPage", () => {
  beforeEach(() => {
    apiMock.mockReset();
  });

  it("consulta la pestaña 'Aprobados' por defecto y muestra los archivos", async () => {
    mockList();
    render(<OutputsPage />);

    expect(await screen.findByText("asset-1.json")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/outputs/approved?page=1&size=20");
    expect(screen.getByText("2.0 KB")).toBeInTheDocument();
    expect(document.title).toBe("Salidas · my princess");
  });

  it("la pestaña 'Revisión estándar' consulta la carpeta output", async () => {
    mockList();
    render(<OutputsPage />);
    await screen.findByText("asset-1.json");

    await userEvent.click(screen.getByRole("button", { name: "Revisión estándar" }));
    expect(apiMock).toHaveBeenLastCalledWith("/outputs/output?page=1&size=20");
  });

  it("abre el modal con el JSON formateado y lo copia", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    mockList();
    render(<OutputsPage />);
    await screen.findByText("asset-1.json");

    await userEvent.click(screen.getByRole("button", { name: "Ver JSON" }));

    expect(apiMock).toHaveBeenCalledWith("/outputs/approved/asset-1");
    expect(await screen.findByText(jsonMatcher)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Copiar" }));
    expect(writeText).toHaveBeenCalledWith(FORMATTED_JSON);
    expect(screen.getByRole("button", { name: "Copiado" })).toBeInTheDocument();
  });

  it("cierra el modal con Escape", async () => {
    mockList();
    render(<OutputsPage />);
    await screen.findByText("asset-1.json");
    await userEvent.click(screen.getByRole("button", { name: "Ver JSON" }));
    await screen.findByText(jsonMatcher);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByText(jsonMatcher)).not.toBeInTheDocument();
  });

  it("cierra el modal al hacer clic fuera", async () => {
    mockList();
    const { container } = render(<OutputsPage />);
    await screen.findByText("asset-1.json");
    await userEvent.click(screen.getByRole("button", { name: "Ver JSON" }));
    await screen.findByText(jsonMatcher);

    fireEvent.click(container.querySelector(".modal-overlay")!);

    expect(screen.queryByText(jsonMatcher)).not.toBeInTheDocument();
  });

  it("no cierra el modal al hacer clic dentro", async () => {
    mockList();
    const { container } = render(<OutputsPage />);
    await screen.findByText("asset-1.json");
    await userEvent.click(screen.getByRole("button", { name: "Ver JSON" }));
    await screen.findByText(jsonMatcher);

    fireEvent.click(container.querySelector(".modal")!);

    expect(screen.getByText(jsonMatcher)).toBeInTheDocument();
  });

  it("muestra un error si el JSON del asset no está disponible", async () => {
    apiMock.mockImplementation((path) => {
      if (/\/outputs\/\w+\/.+/.test(path)) {
        return Promise.reject(new Error("Output not found"));
      }
      return Promise.resolve(makePage([makeOutputFile()]));
    });
    render(<OutputsPage />);
    await screen.findByText("asset-1.json");

    await userEvent.click(screen.getByRole("button", { name: "Ver JSON" }));

    expect(await screen.findByText("Output not found")).toBeInTheDocument();
  });

  it("muestra el estado vacío", async () => {
    apiMock.mockResolvedValue(makePage([]));
    render(<OutputsPage />);

    expect(
      await screen.findByText("No hay elementos para mostrar"),
    ).toBeInTheDocument();
  });

  it("muestra el error de listado y permite reintentar", async () => {
    apiMock.mockRejectedValueOnce(new Error("No se pudo conectar con el servidor"));
    apiMock.mockResolvedValueOnce(makePage([makeOutputFile()]));
    render(<OutputsPage />);

    expect(
      await screen.findByText("No se pudo conectar con el servidor"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("asset-1.json")).toBeInTheDocument();
  });
});
