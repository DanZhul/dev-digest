import { describe, it, expect } from "vitest";
import { formatSeconds } from "./format-duration";

describe("formatSeconds", () => {
  it("rounds to one decimal and shows a dash for an unknown duration", () => {
    expect(formatSeconds(8249)).toBe("8.2s");
    expect(formatSeconds(null)).toBe("—");
  });
});
