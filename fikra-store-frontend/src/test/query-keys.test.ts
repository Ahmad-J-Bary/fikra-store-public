import { describe, expect, it } from "vitest";
import { queryKeys } from "@fikra/query";

describe("query keys", () => {
  it("keeps home and session caches separate", () => {
    expect(queryKeys.home()).toEqual(["home"]);
    expect(queryKeys.session()).toEqual(["session"]);
    expect(queryKeys.home()).not.toEqual(queryKeys.session());
  });
});
