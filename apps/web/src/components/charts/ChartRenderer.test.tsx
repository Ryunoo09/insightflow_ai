import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChartRenderer } from "./ChartRenderer";
import type { ChartResult, ChartSpec } from "./chartUtils";

const result: ChartResult = {
  columns: [{ name: "group", type: "text" }, { name: "value", type: "number" }],
  rows: [{ group: "a", value: 10 }],
  row_count: 1,
};

const base: ChartSpec = { kind: "bar", x: "group", y: "value", series: ["value"], title: "T", reason: "" };

describe("ChartRenderer", () => {
  it("renders nothing for a table spec", () => {
    const { container } = render(<ChartRenderer chart={{ ...base, kind: "table" }} result={result} />);
    expect(container.firstChild).toBeNull();
  });

  it("shows a fallback when the spec no longer matches the data", () => {
    const empty: ChartResult = { ...result, columns: [], rows: [], row_count: 0 };
    const { getByText } = render(<ChartRenderer chart={base} result={empty} />);
    expect(getByText("Data tidak dapat divisualisasikan.")).toBeTruthy();
  });
});