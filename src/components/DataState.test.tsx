import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DataState from "./DataState";

describe("DataState", () => {
  it("muestra 'Cargando…' mientras carga", () => {
    render(
      <DataState loading error={null} onRetry={vi.fn()} empty={false}>
        <p>contenido</p>
      </DataState>,
    );

    expect(screen.getByText("Cargando…")).toBeInTheDocument();
    expect(screen.queryByText("contenido")).not.toBeInTheDocument();
  });

  it("muestra el error y un botón Reintentar que dispara onRetry", async () => {
    const onRetry = vi.fn();
    render(
      <DataState loading={false} error="Algo falló" onRetry={onRetry} empty={false}>
        <p>contenido</p>
      </DataState>,
    );

    expect(screen.getByText("Algo falló")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("muestra el estado vacío por defecto", () => {
    render(
      <DataState loading={false} error={null} onRetry={vi.fn()} empty>
        <p>contenido</p>
      </DataState>,
    );

    expect(screen.getByText("No hay elementos para mostrar")).toBeInTheDocument();
  });

  it("permite personalizar el mensaje de vacío", () => {
    render(
      <DataState
        loading={false}
        error={null}
        onRetry={vi.fn()}
        empty
        emptyMessage="Sin resultados"
      >
        <p>contenido</p>
      </DataState>,
    );

    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
  });

  it("renderiza los hijos cuando hay datos", () => {
    render(
      <DataState loading={false} error={null} onRetry={vi.fn()} empty={false}>
        <p>contenido</p>
      </DataState>,
    );

    expect(screen.getByText("contenido")).toBeInTheDocument();
  });
});
