import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";

describe("Button", () => {
  it("renders a button with the default type", () => {
    render(<Button>Simpan</Button>);
    expect(screen.getByRole("button", { name: "Simpan" }).getAttribute("type")).toBe("button");
  });

  it("renders the child element without a type attribute when asChild is set", () => {
    render(
      <Button asChild>
        <a href="/app">Analisis</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Analisis" });
    expect(link.tagName).toBe("A");
    expect(link.hasAttribute("type")).toBe(false);
  });
});