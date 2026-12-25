import { afterEach, describe, expect, it, vi } from "vitest";
import { getDb } from "./db";

describe("PostgreSQL database configuration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("refuses a non-PostgreSQL connection URL instead of passing it to the PostgreSQL driver", async () => {
    vi.stubEnv("POSTGRES_DATABASE_URL", "sqlite://localhost/example");
    const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await expect(getDb()).resolves.toBeNull();
    expect(warning).toHaveBeenCalledWith("[Database] PostgreSQL configuration is missing or invalid; configure POSTGRES_DATABASE_URL.");
    warning.mockRestore();
  });
});
