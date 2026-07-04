import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import UploadPage from "./UploadPage";
import { api, ApiError } from "../api/client";
import type { UploadResult } from "../api/types";

vi.mock("../api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client")>();
  return { ...actual, api: vi.fn() };
});

const apiMock = vi.mocked(api);

function renderPage() {
  return render(
    <MemoryRouter>
      <UploadPage />
    </MemoryRouter>,
  );
}

function makeFile(name = "video.mp4") {
  return new File(["contenido"], name, { type: "video/mp4" });
}

function getFileInput(container: HTMLElement): HTMLInputElement {
  return container.querySelector('input[type="file"]')!;
}

describe("UploadPage", () => {
  beforeEach(() => {
    apiMock.mockReset();
  });

  it("muestra el nombre y el tamaño del archivo seleccionado", async () => {
    const { container } = renderPage();

    await userEvent.upload(getFileInput(container), makeFile());

    expect(screen.getByText("video.mp4")).toBeInTheDocument();
    expect(screen.getByText(/9 B/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Subir al pipeline" }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Cargar video · my princess");
  });

  it("acepta un archivo por arrastrar y soltar", async () => {
    renderPage();
    const dropzone = screen.getByText(/Arrastra un archivo .mp4/).parentElement!;

    fireEvent.dragOver(dropzone);
    expect(dropzone).toHaveClass("dragging");

    fireEvent.drop(dropzone, { dataTransfer: { files: [makeFile("soltado.mp4")] } });

    expect(dropzone).not.toHaveClass("dragging");
    expect(screen.getByText("soltado.mp4")).toBeInTheDocument();
  });

  it("sube el archivo como multipart con el campo 'file' y muestra el éxito", async () => {
    apiMock.mockResolvedValue({
      filename: "video.mp4",
      size_bytes: 9,
      detail: "Video encolado para procesamiento",
    });
    const { container } = renderPage();
    const file = makeFile();

    await userEvent.upload(getFileInput(container), file);
    await userEvent.click(screen.getByRole("button", { name: "Subir al pipeline" }));

    expect(apiMock).toHaveBeenCalledWith("/videos", {
      method: "POST",
      body: expect.any(FormData),
    });
    const body = apiMock.mock.calls[0][1]!.body as FormData;
    expect(body.get("file")).toBe(file);

    expect(
      await screen.findByText(/Video encolado para procesamiento/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver assets" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("deshabilita el botón y muestra 'Subiendo…' durante la subida", async () => {
    let resolveUpload!: (value: UploadResult) => void;
    apiMock.mockReturnValue(
      new Promise<UploadResult>((resolve) => {
        resolveUpload = resolve;
      }),
    );
    const { container } = renderPage();

    await userEvent.upload(getFileInput(container), makeFile());
    await userEvent.click(screen.getByRole("button", { name: "Subir al pipeline" }));

    const button = screen.getByRole("button", { name: "Subiendo…" });
    expect(button).toBeDisabled();

    resolveUpload({ filename: "video.mp4", size_bytes: 9, detail: "ok" });
    expect(await screen.findByText(/ok/)).toBeInTheDocument();
  });

  it("muestra el mensaje específico para el error 400", async () => {
    apiMock.mockRejectedValue(new ApiError(400, "Invalid extension"));
    const { container } = renderPage();

    // applyAccept: false permite simular un archivo que no es .mp4
    // (en el navegador podría entrar igualmente por arrastrar y soltar)
    const user = userEvent.setup({ applyAccept: false });
    await user.upload(getFileInput(container), makeFile("nota.txt"));
    await user.click(screen.getByRole("button", { name: "Subir al pipeline" }));

    expect(
      await screen.findByText("Solo se aceptan archivos .mp4"),
    ).toBeInTheDocument();
  });

  it("muestra el mensaje específico para el error 409", async () => {
    apiMock.mockRejectedValue(new ApiError(409, "Duplicate filename"));
    const { container } = renderPage();

    await userEvent.upload(getFileInput(container), makeFile());
    await userEvent.click(screen.getByRole("button", { name: "Subir al pipeline" }));

    expect(
      await screen.findByText(
        "Ya existe un archivo con ese nombre en el watchfolder",
      ),
    ).toBeInTheDocument();
  });

  it("muestra el mensaje del backend para otros errores", async () => {
    apiMock.mockRejectedValue(new ApiError(0, "No se pudo conectar con el servidor"));
    const { container } = renderPage();

    await userEvent.upload(getFileInput(container), makeFile());
    await userEvent.click(screen.getByRole("button", { name: "Subir al pipeline" }));

    expect(
      await screen.findByText("No se pudo conectar con el servidor"),
    ).toBeInTheDocument();
  });
});
