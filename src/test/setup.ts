import "@testing-library/jest-dom/vitest";

// Garantiza que ningún test deje temporizadores falsos activos ni mocks
// contaminando al siguiente: los intervalos de auto-refresco se limpian
// con el desmontaje automático de Testing Library y aquí se restauran
// los relojes y los mocks globales.
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
