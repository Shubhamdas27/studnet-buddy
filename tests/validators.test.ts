import { describe, expect, it } from "vitest";

import {
  customRunSchema,
  runCodeSchema,
  submitCodeSchema,
} from "../src/lib/validators";

describe("customRunSchema", () => {
  it("accepts valid competitive custom-run payload", () => {
    const parsed = customRunSchema.safeParse({
      language: "python",
      sourceCode: "print(input())",
      stdin: "hello\n",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects unsupported language", () => {
    const parsed = customRunSchema.safeParse({
      language: "go",
      sourceCode: "package main",
      stdin: "",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects oversized stdin", () => {
    const parsed = customRunSchema.safeParse({
      language: "cpp",
      sourceCode: "#include <bits/stdc++.h>",
      stdin: "a".repeat(100001),
    });

    expect(parsed.success).toBe(false);
  });
});

describe("run and submit schemas", () => {
  it("validate baseline payload shape", () => {
    const runParsed = runCodeSchema.safeParse({
      language: "javascript",
      sourceCode: "console.log(1)",
    });

    const submitParsed = submitCodeSchema.safeParse({
      language: "java",
      sourceCode: "class Main{}",
    });

    expect(runParsed.success).toBe(true);
    expect(submitParsed.success).toBe(true);
  });
});
