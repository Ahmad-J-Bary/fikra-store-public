import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/lib/http";
import {
  changePasswordProblems,
  changePasswordServerError,
} from "@/modules/admin/security/password-change";

const t = (key: string) => key;

describe("change password form", () => {
  it("requires the current password, a long enough new password, and a matching confirm", () => {
    expect(changePasswordProblems("", "short", "other", t)).toEqual({
      current: "security.currentRequired",
      next: "auth.passwordTooShort",
      confirm: "security.passwordMismatch",
    });
  });

  it("rejects a new password that matches the current one", () => {
    expect(changePasswordProblems("admin12345", "admin12345", "admin12345", t)).toEqual({
      next: "security.passwordSame",
    });
  });

  it("maps a wrong current password onto the current field", () => {
    const error = new ApiError("Wrong current password");
    error.code = "unauthorized";
    expect(changePasswordServerError(error, t)).toEqual({
      current: "security.wrongCurrent",
    });
  });
});
