// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import JsonFormatter from "./JsonFormatter";

describe("JSON formatter UI", () => {
  it("formats valid JSON and shows a useful error for invalid JSON", () => {
    render(<JsonFormatter />);
    fireEvent.click(screen.getByRole("button", { name: "Biçimlendir" }));
    expect(screen.getByText(/"welcome": "Cloud Desk"/, { selector: "pre" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("GİRİŞ"), { target: { value: "{bad}" } });
    fireEvent.click(screen.getByRole("button", { name: "Biçimlendir" }));
    expect(screen.getByText(/Unexpected token|Expected property name|not valid JSON/)).toBeTruthy();
  });
});
