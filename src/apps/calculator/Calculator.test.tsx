// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Calculator from "./Calculator";

describe("Calculator UI", () => {
  it("updates the display from button input", () => {
    render(<Calculator />);
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    fireEvent.click(screen.getByRole("button", { name: "+" }));
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    fireEvent.click(screen.getByRole("button", { name: "=" }));
    expect(screen.getByText("9", { selector: ".calc-display strong" })).toBeTruthy();
  });

  it("accepts keyboard input while the calculator is focused", () => {
    const { container } = render(<Calculator />);
    const calculator = container.querySelector(".calc-app");
    if (!calculator) throw new Error("Calculator container was not rendered.");
    fireEvent.pointerDown(calculator);
    fireEvent.keyDown(calculator, { key: "4" });
    expect(screen.getByText("4", { selector: ".calc-display strong" })).toBeTruthy();
  });
});
