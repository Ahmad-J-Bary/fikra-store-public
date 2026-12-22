import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("module router imports", () => {
  it("keeps TanStack router out of src/modules", () => {
    const hits = walk("src/modules").filter(
      (file) =>
        /\.(ts|tsx)$/.test(file) && readFileSync(file, "utf8").includes("@tanstack/react-router"),
    );
    expect(hits).toEqual([]);
  });
});
