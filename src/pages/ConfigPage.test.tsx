import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConfigPage from "./ConfigPage";
import { api } from "../api/client";
import type { AgentConfig } from "../api/types";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

const DEFAULT_CONFIG: AgentConfig = {
  confidence_threshold: 0.8,
  source: "env_default",
};

function getSlider(): HTMLInputElement {
  return document.querySelector('input[type="range"]')!;
}

function getNumberInput(): HTMLInputElement {
  return document.querySelector('input[type="number"]')!;
}

describe("ConfigPage", () => {
  beforeEach(() => {
    apiMock.mockReset();
  });

  it("muestra el umbral actual como porcentaje y su origen por defecto", async () => {
    apiMock.mockResolvedValue(DEFAULT_CONFIG);
    render(<ConfigPage />);

    expect(await screen.findByText("80 %")).toBeInTheDocument();
    expect(screen.getByText("valor por defecto")).toBeInTheDocument();
    expect(apiMock).toHaveBeenCalledWith("/config");
    expect(
      screen.getByText(/se enrutan a la carpeta de aprobados/),
    ).toBeInTheDocument();
    expect(document.title).toBe("Configuración · my princess");
  });

  it("muestra 'configurado por API' cuando el origen es dynamic", async () => {
    apiMock.mockResolvedValue({ confidence_threshold: 0.85, source: "dynamic" });
    render(<ConfigPage />);

    expect(await screen.findByText("85 %")).toBeInTheDocument();
    expect(screen.getByText("configurado por API")).toBeInTheDocument();
  });

  it("mantiene sincronizados el slider y el input numérico", async () => {
    apiMock.mockResolvedValue(DEFAULT_CONFIG);
    render(<ConfigPage />);
    await screen.findByText("80 %");

    fireEvent.change(getSlider(), { target: { value: "90" } });
    expect(getNumberInput()).toHaveValue(90);

    fireEvent.change(getNumberInput(), { target: { value: "45" } });
    expect(getSlider()).toHaveValue("45");
  });

  it("limita el valor al rango 0–100", async () => {
    apiMock.mockResolvedValue(DEFAULT_CONFIG);
    render(<ConfigPage />);
    await screen.findByText("80 %");

    fireEvent.change(getNumberInput(), { target: { value: "150" } });
    expect(getNumberInput()).toHaveValue(100);

    fireEvent.change(getNumberInput(), { target: { value: "-10" } });
    expect(getNumberInput()).toHaveValue(0);
  });

  it("guarda el umbral dividido entre 100 y recarga la configuración", async () => {
    apiMock.mockResolvedValue(DEFAULT_CONFIG);
    render(<ConfigPage />);
    await screen.findByText("80 %");

    apiMock.mockReset();
    apiMock.mockResolvedValue({ confidence_threshold: 0.9, source: "dynamic" });

    fireEvent.change(getSlider(), { target: { value: "90" } });
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(apiMock).toHaveBeenCalledWith("/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confidence_threshold: 0.9 }),
    });
    expect(await screen.findByText("Umbral actualizado")).toBeInTheDocument();
    expect(screen.getByText("90 %")).toBeInTheDocument();
    expect(screen.getByText("configurado por API")).toBeInTheDocument();
  });

  it("muestra el error si el guardado falla", async () => {
    apiMock.mockResolvedValueOnce(DEFAULT_CONFIG);
    render(<ConfigPage />);
    await screen.findByText("80 %");

    apiMock.mockRejectedValueOnce(new Error("Solicitud inválida"));
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("Solicitud inválida")).toBeInTheDocument();
  });

  it("muestra el error de carga inicial y permite reintentar", async () => {
    apiMock.mockRejectedValueOnce(new Error("No se pudo conectar con el servidor"));
    apiMock.mockResolvedValueOnce(DEFAULT_CONFIG);
    render(<ConfigPage />);

    expect(
      await screen.findByText("No se pudo conectar con el servidor"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("80 %")).toBeInTheDocument();
  });
});
