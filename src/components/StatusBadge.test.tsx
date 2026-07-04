import { render, screen } from "@testing-library/react";
import StatusBadge from "./StatusBadge";
import type { AssetStatus } from "../api/types";

const CASES: [AssetStatus, string][] = [
  ["PENDING_VALIDATION", "badge-green"],
  ["FAILED", "badge-red"],
  ["NEEDS_REVIEW", "badge-amber"],
  ["DUPLICATE", "badge-gray"],
  ["DETECTED", "badge-blue"],
  ["TRANSCRIBING", "badge-blue"],
  ["TRANSCRIBED", "badge-blue"],
  ["STRUCTURING", "badge-blue"],
];

describe("StatusBadge", () => {
  it.each(CASES)("muestra %s con la clase %s", (status, colorClass) => {
    render(<StatusBadge status={status} />);
    const badge = screen.getByText(status);
    expect(badge).toHaveClass("badge", colorClass);
  });
});
