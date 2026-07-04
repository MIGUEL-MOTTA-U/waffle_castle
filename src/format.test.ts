import {
  fileNameFromPath,
  formatBytes,
  formatConfidence,
  formatDate,
  formatDuration,
} from "./format";

describe("formatDate", () => {
  it("formatea una fecha ISO como fecha local legible", () => {
    const result = formatDate("2026-07-04T10:30:00Z");
    expect(result).toMatch(/2026/);
  });

  it("devuelve el valor original si la fecha es inválida", () => {
    expect(formatDate("no-es-fecha")).toBe("no-es-fecha");
  });
});

describe("formatConfidence", () => {
  it("formatea la confianza como porcentaje", () => {
    expect(formatConfidence(0.92)).toBe("92 %");
  });

  it("redondea al entero más cercano", () => {
    expect(formatConfidence(0.856)).toBe("86 %");
  });

  it("devuelve un guion si es null", () => {
    expect(formatConfidence(null)).toBe("—");
  });
});

describe("formatDuration", () => {
  it("formatea los minutos con un decimal", () => {
    expect(formatDuration(14.13)).toBe("14.1 min");
  });

  it("devuelve un guion si es null", () => {
    expect(formatDuration(null)).toBe("—");
  });
});

describe("formatBytes", () => {
  it("muestra bytes por debajo de 1 KB", () => {
    expect(formatBytes(512)).toBe("512 B");
  });

  it("muestra KB por debajo de 1 MB", () => {
    expect(formatBytes(2048)).toBe("2.0 KB");
  });

  it("muestra MB a partir de 1 MB", () => {
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });
});

describe("fileNameFromPath", () => {
  it("extrae el nombre de una ruta con separadores /", () => {
    expect(fileNameFromPath("/watch/videos/clase01.mp4")).toBe("clase01.mp4");
  });

  it("extrae el nombre de una ruta con separadores \\", () => {
    expect(fileNameFromPath("C:\\watch\\clase02.mp4")).toBe("clase02.mp4");
  });

  it("devuelve la ruta original si termina en separador", () => {
    expect(fileNameFromPath("videos/")).toBe("videos/");
  });
});
