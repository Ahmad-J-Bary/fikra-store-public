import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("services transport", () => {
  it("does not import request from @fikra/lib", () => {
    const catalog = readFileSync("packages/services/src/catalog.ts", "utf8");
    expect(catalog).not.toMatch(/from "@fikra\/lib"/);
    expect(catalog).toMatch(/@fikra\/api-client/);
  });
});
