import type { Verdict } from "@prisma/client";

import type { SupportedLanguage } from "@/lib/constants";
import { mapJudge0StatusToVerdict } from "@/lib/verdict";

type JudgeRequest = {
  language: SupportedLanguage;
  sourceCode: string;
  stdin: string;
  expectedOutput?: string;
  timeLimitSec?: number;
  memoryLimitKb?: number;
};

type JudgeResult = {
  token: string;
  statusId: number;
  statusDescription: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  time: number;
  memory: number;
};

export type TestCase = {
  input: string;
  output: string;
};

export type EvaluatedTestCase = {
  input: string;
  expectedOutput: string;
  actualOutput: string;
  verdict: Verdict;
  statusDescription: string;
};

export type EvaluationSummary = {
  verdict: Verdict;
  passedTests: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  stdout: string;
  stderr: string;
  compileOutput: string;
  judgeToken: string;
  testResults: EvaluatedTestCase[];
};

export type CustomRunSummary = {
  verdict: Verdict;
  runtimeMs: number;
  memoryKb: number;
  stdout: string;
  stderr: string;
  compileOutput: string;
  statusDescription: string;
  judgeToken: string;
};

const LANGUAGE_ID_MAP: Record<SupportedLanguage, number> = {
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
};

const DEFAULT_JUDGE0_FALLBACK_BASE_URL = "https://ce.judge0.com";

class JudgeRequestError extends Error {
  readonly status?: number;
  readonly responseBody?: string;

  constructor(message: string, status?: number, responseBody?: string) {
    super(message);
    this.name = "JudgeRequestError";
    this.status = status;
    this.responseBody = responseBody;
  }
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function getJudgeHeaders(baseUrl: string): HeadersInit {
  const apiKey = process.env.JUDGE0_API_KEY;
  const host = new URL(baseUrl).host;
  const isRapidApiHost = host.includes("rapidapi.com");

  if (isRapidApiHost) {
    if (!apiKey) {
      throw new Error("JUDGE0_API_KEY is missing for RapidAPI Judge0 endpoint");
    }

    return {
      "Content-Type": "application/json",
      "X-RapidAPI-Key": apiKey,
      "X-RapidAPI-Host": host,
    };
  }

  return {
    "Content-Type": "application/json",
  };
}

async function executeAgainstEndpoint(
  input: JudgeRequest,
  baseUrl: string,
  timeoutMs: number,
): Promise<JudgeResult> {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);

  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  let response: Response;
  try {
    const requestBody = {
      source_code: input.sourceCode,
      language_id: LANGUAGE_ID_MAP[input.language],
      stdin: input.stdin,
      ...(typeof input.expectedOutput === "string"
        ? { expected_output: input.expectedOutput }
        : {}),
      cpu_time_limit: input.timeLimitSec ?? 2,
      memory_limit: input.memoryLimitKb ?? 262144,
      redirect_stderr_to_stdout: false,
    };

    response = await fetch(
      `${normalizedBaseUrl}/submissions?base64_encoded=false&wait=true`,
      {
        method: "POST",
        headers: getJudgeHeaders(normalizedBaseUrl),
        body: JSON.stringify(requestBody),
        cache: "no-store",
        signal: controller.signal,
      },
    );
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Judge0 request timed out");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const responseBody = await response.text().catch(() => "");
    throw new JudgeRequestError(
      `Judge0 request failed with status ${response.status}`,
      response.status,
      responseBody,
    );
  }

  const data = (await response.json()) as {
    token?: string;
    status?: { id?: number; description?: string };
    stdout?: string;
    stderr?: string;
    compile_output?: string;
    time?: string | number;
    memory?: string | number;
  };

  const statusId = data.status?.id ?? 7;
  const statusDescription = data.status?.description ?? "Runtime Error";

  return {
    token: data.token ?? "",
    statusId,
    statusDescription,
    stdout: data.stdout ?? "",
    stderr: data.stderr ?? "",
    compileOutput: data.compile_output ?? "",
    time: Number(data.time ?? 0),
    memory: Number(data.memory ?? 0),
  };
}

function shouldUsePublicFallback(
  error: unknown,
  primaryBaseUrl: string,
  fallbackBaseUrl: string,
): boolean {
  const publicFallbackEnabled =
    process.env.JUDGE0_ENABLE_PUBLIC_FALLBACK === "true";

  if (!publicFallbackEnabled) {
    return false;
  }

  const primaryHost = new URL(primaryBaseUrl).host.toLowerCase();
  const isRapidApiHost = primaryHost.includes("rapidapi.com");
  const sameEndpoint =
    normalizeBaseUrl(primaryBaseUrl) === normalizeBaseUrl(fallbackBaseUrl);

  if (!isRapidApiHost || sameEndpoint) {
    return false;
  }

  if (error instanceof JudgeRequestError) {
    if (error.status && [401, 403, 404, 429].includes(error.status)) {
      return true;
    }

    const details =
      `${error.message} ${error.responseBody ?? ""}`.toLowerCase();
    return (
      details.includes("not subscribed") ||
      details.includes("api doesn't exists") ||
      details.includes("forbidden")
    );
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return message.includes("rapidapi") || message.includes("judge0");
  }

  return false;
}

async function executeAgainstJudge0(input: JudgeRequest): Promise<JudgeResult> {
  const primaryBaseUrl = process.env.JUDGE0_BASE_URL;
  if (!primaryBaseUrl) {
    throw new Error("JUDGE0_BASE_URL is missing");
  }

  const timeoutMs = Math.max(
    Number(process.env.JUDGE0_TIMEOUT_MS ?? "15000"),
    1000,
  );
  const fallbackBaseUrl =
    process.env.JUDGE0_FALLBACK_BASE_URL ?? DEFAULT_JUDGE0_FALLBACK_BASE_URL;

  try {
    return await executeAgainstEndpoint(input, primaryBaseUrl, timeoutMs);
  } catch (error: unknown) {
    if (!shouldUsePublicFallback(error, primaryBaseUrl, fallbackBaseUrl)) {
      throw error;
    }

    return executeAgainstEndpoint(input, fallbackBaseUrl, timeoutMs);
  }
}

export async function evaluateTestCases(params: {
  language: SupportedLanguage;
  sourceCode: string;
  testCases: TestCase[];
  timeLimitSec?: number;
  memoryLimitKb?: number;
}): Promise<EvaluationSummary> {
  const testResults: EvaluatedTestCase[] = [];

  let passedTests = 0;
  let runtimeMs = 0;
  let memoryKb = 0;
  let stdout = "";
  let stderr = "";
  let compileOutput = "";
  let judgeToken = "";
  let verdict: Verdict = "AC";

  for (const testCase of params.testCases) {
    const result = await executeAgainstJudge0({
      language: params.language,
      sourceCode: params.sourceCode,
      stdin: testCase.input,
      expectedOutput: testCase.output,
      timeLimitSec: params.timeLimitSec,
      memoryLimitKb: params.memoryLimitKb,
    });

    const currentVerdict = mapJudge0StatusToVerdict(result.statusId);

    runtimeMs = Math.max(runtimeMs, Math.floor(result.time * 1000));
    memoryKb = Math.max(memoryKb, result.memory);
    stdout = result.stdout;
    stderr = result.stderr;
    compileOutput = result.compileOutput;
    judgeToken = result.token;

    testResults.push({
      input: testCase.input,
      expectedOutput: testCase.output,
      actualOutput: result.stdout,
      verdict: currentVerdict,
      statusDescription: result.statusDescription,
    });

    if (currentVerdict === "AC") {
      passedTests += 1;
      continue;
    }

    verdict = currentVerdict;
    break;
  }

  if (passedTests === params.testCases.length) {
    verdict = "AC";
  }

  return {
    verdict,
    passedTests,
    totalTests: params.testCases.length,
    runtimeMs,
    memoryKb,
    stdout,
    stderr,
    compileOutput,
    judgeToken,
    testResults,
  };
}

export async function executeWithCustomInput(params: {
  language: SupportedLanguage;
  sourceCode: string;
  stdin: string;
  timeLimitSec?: number;
  memoryLimitKb?: number;
}): Promise<CustomRunSummary> {
  const result = await executeAgainstJudge0({
    language: params.language,
    sourceCode: params.sourceCode,
    stdin: params.stdin,
    timeLimitSec: params.timeLimitSec,
    memoryLimitKb: params.memoryLimitKb,
  });

  return {
    verdict: mapJudge0StatusToVerdict(result.statusId),
    runtimeMs: Math.floor(result.time * 1000),
    memoryKb: result.memory,
    stdout: result.stdout,
    stderr: result.stderr,
    compileOutput: result.compileOutput,
    statusDescription: result.statusDescription,
    judgeToken: result.token,
  };
}
