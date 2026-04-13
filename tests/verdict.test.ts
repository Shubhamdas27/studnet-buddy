import { describe, expect, it } from "vitest";

import { mapJudge0StatusToVerdict } from "../src/lib/verdict";

describe("mapJudge0StatusToVerdict", () => {
  it("maps accepted and pending statuses", () => {
    expect(mapJudge0StatusToVerdict(1)).toBe("PENDING");
    expect(mapJudge0StatusToVerdict(2)).toBe("PENDING");
    expect(mapJudge0StatusToVerdict(3)).toBe("AC");
  });

  it("maps wrong answer and limits correctly", () => {
    expect(mapJudge0StatusToVerdict(4)).toBe("WA");
    expect(mapJudge0StatusToVerdict(5)).toBe("TLE");
    expect(mapJudge0StatusToVerdict(13)).toBe("MLE");
  });

  it("maps compile and runtime failures", () => {
    expect(mapJudge0StatusToVerdict(6)).toBe("CE");
    expect(mapJudge0StatusToVerdict(7)).toBe("RE");
    expect(mapJudge0StatusToVerdict(12)).toBe("RE");
    expect(mapJudge0StatusToVerdict(99)).toBe("RE");
  });
});
