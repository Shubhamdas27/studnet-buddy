import type { SupportedLanguage } from "@/lib/constants";

export type ProblemTestCase = {
  input: string;
  output: string;
};

export type StarterCodeMap = Record<SupportedLanguage, string>;

const EMPTY_STARTER_CODE: StarterCodeMap = {
  cpp: "",
  java: "",
  python: "",
  javascript: "",
};

export function parseTestCases(value: unknown): ProblemTestCase[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((testCase): ProblemTestCase[] => {
    if (!testCase || typeof testCase !== "object") {
      return [];
    }

    const input = "input" in testCase ? testCase.input : "";
    const output = "output" in testCase ? testCase.output : "";

    if (typeof input !== "string" || typeof output !== "string") {
      return [];
    }

    return [{ input, output }];
  });
}

export function parseStarterCode(value: unknown): StarterCodeMap {
  if (!value || typeof value !== "object") {
    return EMPTY_STARTER_CODE;
  }

  const safeValue = value as Record<string, unknown>;

  return {
    cpp: typeof safeValue.cpp === "string" ? safeValue.cpp : "",
    java: typeof safeValue.java === "string" ? safeValue.java : "",
    python: typeof safeValue.python === "string" ? safeValue.python : "",
    javascript:
      typeof safeValue.javascript === "string" ? safeValue.javascript : "",
  };
}
