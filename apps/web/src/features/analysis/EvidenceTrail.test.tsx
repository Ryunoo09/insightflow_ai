import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AnalysisPlan, ResultEnvelope } from "./api";
import { EvidenceTrail } from "./components";

const plan: AnalysisPlan = {
  tool: "aggregate",
  column: "sales",
  aggregation: "sum",
  intent: "Total penjualan",
};

const result: ResultEnvelope = {
  tool: "aggregate",
  columns: [{ name: "total", type: "number" }],
  rows: [{ total: 1234 }],
  row_count: 1234,
  execution_time_ms: 12,
  summary_stats: {},
};

describe("EvidenceTrail", () => {
  it("shows plan tool, row count and grounded state", () => {
    render(<EvidenceTrail plan={plan} result={result} grounded />);

    expect(screen.getByText("aggregate")).toBeTruthy();
    expect(screen.getByText("1.234 baris")).toBeTruthy();
    expect(screen.getByText("Terverifikasi")).toBeTruthy();
  });

  it("flags an ungrounded narrative", () => {
    render(<EvidenceTrail plan={plan} result={result} grounded={false} />);
    expect(screen.getByText("Perlu dicek")).toBeTruthy();
  });

  it("renders placeholders when a history entry has no evidence", () => {
    render(<EvidenceTrail />);
    expect(screen.getAllByText("—")).toHaveLength(3);
  });
});