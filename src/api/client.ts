const BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function extractDetail(status: number, body: unknown): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  if (status === 422) return "Solicitud inválida";
  return `Error del servidor (${status})`;
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api/v1${path}`, options);
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor");
  }

  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // cuerpo no JSON: se usa el mensaje genérico
    }
    throw new ApiError(response.status, extractDetail(response.status, body));
  }

  return response.json() as Promise<T>;
}
