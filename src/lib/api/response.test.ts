import { describe, expect, it } from "vitest";
import { StorageConfigurationError } from "@/lib/storage/types";
import { errorResponse } from "./response";

describe("errorResponse", () => {
  it("reports storage configuration errors without exposing internals", async () => {
    const response = errorResponse(
      new StorageConfigurationError("STORAGE_PROVIDER=vercel-blob seçili, ancak BLOB_READ_WRITE_TOKEN tanımlı değil."),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "STORAGE_PROVIDER=vercel-blob seçili, ancak BLOB_READ_WRITE_TOKEN tanımlı değil.",
    });
  });
});
