import { describe, expect, it } from "vitest";
import { StorageConfigurationError } from "@/lib/storage/types";
import { errorResponse } from "./response";

describe("errorResponse", () => {
  it("reports storage configuration errors without exposing internals", async () => {
    const response = errorResponse(
      new StorageConfigurationError(
        "Vercel Blob store bağlı değil veya BLOB_READ_WRITE_TOKEN eksik. Vercel Project Settings → Storage bölümünden Blob store’u bağlayın.",
      ),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "Vercel Blob store bağlı değil veya BLOB_READ_WRITE_TOKEN eksik. Vercel Project Settings → Storage bölümünden Blob store’u bağlayın.",
    });
  });
});
