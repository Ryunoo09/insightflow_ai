import { describe, expect, it } from "vitest";

import {
  buildPieData,
  buildScatterData,
  buildSeriesData,
  chartAxes,
  formatAxis,
  formatMetric,
  type ChartResult,
  type ChartSpec,
} from "./chartUtils";

const result: ChartResult = {
  columns: [
    { name: "group", type: "text" },
    { name: "value", type: "number" },
  ],
  rows: [
    { group: "a", value: 10 },
    { group: "b", value: 20 },
    { group: "c", value: Number.NaN },
  ],
  row_count: 3,
};

const spec: ChartSpec = { kind: "bar", x: "group", y: "value", series: ["value"], title: "T", reason: "" };

describe("chartAxes", () => {
  it("uses the requested fields", () => {
    expect(chartAxes(spec, result)).toEqual({ xKey: "group", keys: ["value"] });
  });

  it("falls back to the first/last column when the spec names missing fields", () => {
    const missing: ChartSpec = { ...spec, x: "nope", y: "gone", series: ["also-gone"] };
    expect(chartAxes(missing, result)).toEqual({ xKey: "group", keys: ["value"] });
  });
});

describe("buildSeriesData", () => {
  it("drops rows without a numeric value", () => {
    expect(buildSeriesData(spec, result)).toEqual([
      { label: "a", value: 10 },
      { label: "b", value: 20 },
    ]);
  });
});

describe("buildPieData", () => {
  it("maps category -> value", () => {
    expect(buildPieData({ ...spec, kind: "pie" }, result)).toEqual([
      { name: "a", value: 10 },
      { name: "b", value: 20 },
    ]);
  });
});

describe("buildScatterData", () => {
  it("requires two numeric axes", () => {
    const numeric: ChartResult = {
      columns: [
        { name: "x", type: "number" },
        { name: "y", type: "number" },
      ],
      rows: [
        { x: 1, y: 2 },
        { x: "text", y: 3 },
      ],
      row_count: 2,
    };
    const scatter: ChartSpec = { kind: "scatter", x: "x", y: "y", series: ["y"], title: "", reason: "" };
    expect(buildScatterData(scatter, numeric)).toEqual([{ x: 1, y: 2, label: "1" }]);
  });
});

describe("formatMetric", () => {
  it("groups with Indonesian separators", () => {
    expect(formatMetric(1234.5).replace(/[^\d]/g, "")).toBe("12345");
  });
});

describe("formatAxis", () => {
  it("uses compact units so a million never clips the axis gutter", () => {
    expect(formatAxis(1_000_000).replace(/\s/g, "")).toBe("1jt");
    expect(formatAxis(500_000).replace(/\s/g, "")).toBe("500rb");
    expect(formatAxis(Number.NaN)).toBe("");
  });
});