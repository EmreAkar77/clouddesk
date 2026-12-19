import type { DesktopWindow } from "@/types";

export type WindowAction =
  | { type: "open"; window: DesktopWindow }
  | { type: "close"; id: string }
  | { type: "minimize"; id: string }
  | { type: "restore"; id: string }
  | { type: "maximize"; id: string }
  | { type: "focus"; id: string }
  | { type: "move"; id: string; x: number; y: number }
  | { type: "resize"; id: string; x: number; y: number; width: number; height: number }
  | { type: "close-all" };

export function windowReducer(state: DesktopWindow[], action: WindowAction): DesktopWindow[] {
  const maxZ = state.reduce((highest, item) => Math.max(highest, item.zIndex), 0);
  switch (action.type) {
    case "open":
      return [...state, { ...action.window, zIndex: maxZ + 1 }];
    case "close":
      return state.filter((item) => item.id !== action.id);
    case "close-all":
      return [];
    case "minimize":
      return state.map((item) => item.id === action.id ? { ...item, minimized: true } : item);
    case "restore":
    case "focus":
      return state.map((item) => item.id === action.id ? { ...item, minimized: false, zIndex: maxZ + 1 } : item);
    case "maximize":
      return state.map((item) => item.id === action.id ? { ...item, maximized: !item.maximized, minimized: false, zIndex: maxZ + 1 } : item);
    case "move":
      return state.map((item) => item.id === action.id ? { ...item, x: action.x, y: action.y } : item);
    case "resize":
      return state.map((item) => item.id === action.id ? {
        ...item, x: action.x, y: action.y, width: action.width, height: action.height,
      } : item);
  }
}
