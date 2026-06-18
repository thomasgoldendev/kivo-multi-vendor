import { describe, it, expect } from "vitest";
import { getApiError } from "./api-error";

describe("getApiError", () => {
  it("returns undefined when there is no response message", () => {
    expect(getApiError(new Error("network"))).toBeUndefined();
    expect(getApiError(undefined)).toBeUndefined();
    expect(getApiError({ response: { data: {} } })).toBeUndefined();
  });

  it("returns a single string message as-is", () => {
    const err = { response: { data: { message: "Email already in use" } } };
    expect(getApiError(err)).toBe("Email already in use");
  });

  it("joins an array of validation messages with commas", () => {
    const err = {
      response: { data: { message: ["name is required", "price must be > 0"] } },
    };
    expect(getApiError(err)).toBe("name is required, price must be > 0");
  });
});
