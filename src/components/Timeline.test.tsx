import type { ReactElement } from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Timeline from "./Timeline";
import { makeLog } from "../test/fixtures";

function renderTimeline(ui: ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("Timeline", () => {
  it("muestra la etapa, la transición de estados y la duración", () => {
    renderTimeline(<Timeline logs={[makeLog()]} />);

    expect(screen.getByText("transcription")).toBeInTheDocument();
    expect(screen.getByText("DETECTED")).toBeInTheDocument();
    expect(screen.getByText("TRANSCRIBING")).toBeInTheDocument();
    expect(screen.getByText(/1200 ms/)).toBeInTheDocument();
  });

  it("muestra un guion cuando no hay estado de origen", () => {
    renderTimeline(<Timeline logs={[makeLog({ status_from: null })]} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("omite la duración cuando es null", () => {
    renderTimeline(<Timeline logs={[makeLog({ duration_ms: null })]} />);
    expect(screen.queryByText(/ms/)).not.toBeInTheDocument();
  });

  it("muestra el detalle de error cuando existe", () => {
    renderTimeline(
      <Timeline logs={[makeLog({ error_detail: "Fallo de transcripción" })]} />,
    );
    expect(screen.getByText("Fallo de transcripción")).toBeInTheDocument();
  });

  it("no enlaza al asset por defecto", () => {
    renderTimeline(<Timeline logs={[makeLog()]} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("enlaza al asset cuando linkToAsset es true", () => {
    renderTimeline(<Timeline logs={[makeLog({ asset_id: "abc-123" })]} linkToAsset />);
    const link = screen.getByRole("link", { name: "abc-123" });
    expect(link).toHaveAttribute("href", "/assets/abc-123");
  });
});
