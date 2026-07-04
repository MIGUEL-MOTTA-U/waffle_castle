import { api, ApiError } from "./client";

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

// Convierte el rechazo esperado en un ApiError tipado para las aserciones.
function expectApiError(promise: Promise<unknown>): Promise<ApiError> {
  return promise.then(
    () => {
      throw new Error("se esperaba un ApiError");
    },
    (err) => err as ApiError,
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("api", () => {
  it("antepone la base y /api/v1 a la ruta", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ status: "ok" }));

    await api("/health");

    expect(fetchMock).toHaveBeenCalledWith(`${BASE}/api/v1/health`, undefined);
  });

  it("devuelve el JSON tipado en respuestas exitosas", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ items: [], total_pages: 0 }),
    );

    const result = await api<{ items: unknown[]; total_pages: number }>("/assets");

    expect(result).toEqual({ items: [], total_pages: 0 });
  });

  it("pasa las opciones de fetch (método y cuerpo)", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ ok: true }));

    await api("/config", { method: "PUT", body: "{}" });

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE}/api/v1/config`,
      { method: "PUT", body: "{}" },
    );
  });

  it("lanza ApiError con el detail del backend cuando es string", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ detail: "Asset not found" }, 404),
    );

    const error = await expectApiError(api("/assets/nope"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(404);
    expect(error.message).toBe("Asset not found");
  });

  it("muestra 'Solicitud inválida' en 422 con detail de validación (lista)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ detail: [{ msg: "value out of range" }] }, 422),
    );

    const error = await expectApiError(api("/config"));

    expect(error.status).toBe(422);
    expect(error.message).toBe("Solicitud inválida");
  });

  it("usa un mensaje genérico si el cuerpo del error no es JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Internal Server Error", { status: 500 }),
    );

    const error = await expectApiError(api("/assets"));

    expect(error.status).toBe(500);
    expect(error.message).toBe("Error del servidor (500)");
  });

  it("muestra error de conexión cuando fetch falla (red caída)", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await expectApiError(api("/health"));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toBe("No se pudo conectar con el servidor");
  });

  it("usa http://localhost:8000 como base por defecto si no hay variable de entorno", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    vi.resetModules();
    const { api: freshApi } = await import("./client");
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ status: "ok" }));

    await freshApi("/health");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/health",
      undefined,
    );
    vi.unstubAllEnvs();
  });
});
