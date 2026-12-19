import type { CloudEntry, DesktopSettings } from "@/types";

export class StorageNotFoundError extends Error {}
export class StorageConfigurationError extends Error {}

export interface StorageProvider {
  initialize(desktopCode: string): Promise<void>;
  list(desktopCode: string, folderPath: string): Promise<CloudEntry[]>;
  upload(desktopCode: string, path: string, data: Buffer, contentType: string, overwrite?: boolean): Promise<void>;
  download(desktopCode: string, path: string): Promise<{ data: Buffer; contentType: string }>;
  delete(desktopCode: string, path: string): Promise<void>;
  rename(desktopCode: string, oldPath: string, newPath: string): Promise<void>;
  createFolder(desktopCode: string, path: string): Promise<void>;
  deleteFolder(desktopCode: string, path: string): Promise<void>;
  readSettings(desktopCode: string): Promise<DesktopSettings>;
  saveSettings(desktopCode: string, settings: DesktopSettings): Promise<void>;
  getUsedBytes(desktopCode: string): Promise<number>;
}
