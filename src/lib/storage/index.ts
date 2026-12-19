import "server-only";
import { LocalStorageProvider } from "./local-provider";
import { VercelBlobStorageProvider } from "./blob-provider";
import { StorageConfigurationError, type StorageProvider } from "./types";

let provider: StorageProvider | undefined;

export function getStorageProvider(): StorageProvider {
  if (provider) return provider;
  const selection = process.env.STORAGE_PROVIDER || (process.env.VERCEL ? "vercel-blob" : "local");
  if (selection === "local") provider = new LocalStorageProvider();
  else if (selection === "vercel-blob") {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new StorageConfigurationError(
        "Vercel Blob store bağlı değil veya BLOB_READ_WRITE_TOKEN eksik. Vercel Project Settings → Storage bölümünden Blob store’u bağlayın, Environment Variables’a BLOB_READ_WRITE_TOKEN ekleyin ve ardından yeniden deploy edin.",
      );
    }
    if (!process.env.CLOUD_DESK_NAMESPACE_SECRET || process.env.CLOUD_DESK_NAMESPACE_SECRET.length < 32) {
      throw new StorageConfigurationError("STORAGE_PROVIDER=vercel-blob seçili, ancak en az 32 karakterli CLOUD_DESK_NAMESPACE_SECRET tanımlı değil.");
    }
    provider = new VercelBlobStorageProvider();
  } else {
    throw new StorageConfigurationError(`Bilinmeyen STORAGE_PROVIDER değeri: ${selection}`);
  }
  return provider;
}
