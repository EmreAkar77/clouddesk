import { describe, expect, it } from "vitest";
import { windowReducer } from "./reducer";
import type { DesktopWindow } from "@/types";

const sample = (id: string, zIndex = 1): DesktopWindow => ({
  id, app: "notepad", title: "Not Defteri", x: 10, y: 10, width: 500, height: 400,
  zIndex, minimized: false, maximized: false,
});

describe("windowReducer", () => {
  it("opens independent windows and raises focus order", () => {
    const state = windowReducer([sample("a")], { type: "open", window: sample("b") });
    expect(state).toHaveLength(2);
    expect(state[1].zIndex).toBe(2);
  });
  it("minimizes, restores, maximizes, and closes a window", () => {
    let state = windowReducer([sample("a")], { type: "minimize", id: "a" });
    expect(state[0].minimized).toBe(true);
    state = windowReducer(state, { type: "restore", id: "a" });
    expect(state[0].minimized).toBe(false);
    state = windowReducer(state, { type: "maximize", id: "a" });
    expect(state[0].maximized).toBe(true);
    expect(windowReducer(state, { type: "close", id: "a" })).toHaveLength(0);
  });
  it("updates window geometry", () => {
    const state = windowReducer([sample("a")], { type: "move", id: "a", x: 40, y: 50 });
    expect(state[0]).toMatchObject({ x: 40, y: 50 });
  });
});
