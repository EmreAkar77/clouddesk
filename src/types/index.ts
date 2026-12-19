export type EntryKind = "file" | "folder";

export interface CloudEntry {
  name: string;
  path: string;
  kind: EntryKind;
  size: number;
  contentType: string;
  updatedAt: string;
}

export interface DesktopSettings {
  theme: "dark" | "light";
  wallpaper: "aurora" | "coast";
}

export interface AppProps {
  onSaveText?: (name: string, text: string) => Promise<void>;
  onSaveFile?: (name: string, file: Blob) => Promise<void>;
  onFileSystemChange?: () => void;
  onOpenText?: () => Promise<{ name: string; text: string } | null>;
  openDocument?: { name: string; text: string };
}

export interface DesktopWindow {
  id: string;
  app: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}
