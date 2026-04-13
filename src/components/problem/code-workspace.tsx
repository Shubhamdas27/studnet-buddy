"use client";

import Editor from "@monaco-editor/react";
import type { Verdict } from "@prisma/client";
import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { SupportedLanguage } from "@/lib/constants";
import { LANGUAGE_LABELS, SUPPORTED_LANGUAGES } from "@/lib/constants";
import type { StarterCodeMap } from "@/lib/problem-json";
import { cn } from "@/lib/utils";

type ExecutionResponse = {
  verdict: Verdict;
  passedTests: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  stdout: string;
  stderr: string;
  compileOutput: string;
  testResults?: Array<{
    input: string;
    expectedOutput: string;
    actualOutput: string;
    verdict: Verdict;
    statusDescription: string;
  }>;
  awardedPoints?: number;
  streak?: number;
  badges?: string[];
};

type CustomExecutionResponse = {
  verdict: Verdict;
  runtimeMs: number;
  memoryKb: number;
  stdout: string;
  stderr: string;
  compileOutput: string;
  statusDescription: string;
  judgeToken: string;
};

type CodeWorkspaceProps = {
  problemSlug: string;
  starterCode: StarterCodeMap;
  isAuthenticated: boolean;
  contestId?: string | null;
  allowSubmit?: boolean;
};

const VERDICT_STYLE: Record<Verdict, string> = {
  PENDING: "text-blue-300",
  AC: "text-emerald-300",
  WA: "text-rose-300",
  TLE: "text-amber-300",
  MLE: "text-orange-300",
  CE: "text-pink-300",
  RE: "text-red-300",
};

const MONACO_LANGUAGE: Record<SupportedLanguage, string> = {
  cpp: "cpp",
  java: "java",
  python: "python",
  javascript: "javascript",
};

function getDraftStorageKey(
  problemSlug: string,
  language: SupportedLanguage,
): string {
  return `pp:draft:${problemSlug}:${language}`;
}

function getLanguageDrafts(
  problemSlug: string,
  starterCode: StarterCodeMap,
): StarterCodeMap {
  return {
    cpp:
      window.localStorage.getItem(getDraftStorageKey(problemSlug, "cpp")) ??
      starterCode.cpp,
    java:
      window.localStorage.getItem(getDraftStorageKey(problemSlug, "java")) ??
      starterCode.java,
    python:
      window.localStorage.getItem(getDraftStorageKey(problemSlug, "python")) ??
      starterCode.python,
    javascript:
      window.localStorage.getItem(
        getDraftStorageKey(problemSlug, "javascript"),
      ) ?? starterCode.javascript,
  };
}

function getVerdictLabel(verdict: Verdict): string {
  switch (verdict) {
    case "AC":
      return "Accepted";
    case "WA":
      return "Wrong Answer";
    case "TLE":
      return "Time Limit Exceeded";
    case "MLE":
      return "Memory Limit Exceeded";
    case "CE":
      return "Compilation Error";
    case "RE":
      return "Runtime Error";
    default:
      return "Pending";
  }
}

export function CodeWorkspace({
  problemSlug,
  starterCode,
  isAuthenticated,
  contestId,
  allowSubmit = true,
}: CodeWorkspaceProps) {
  const [language, setLanguage] = useState<SupportedLanguage>("python");
  const [codeByLanguage, setCodeByLanguage] =
    useState<StarterCodeMap>(starterCode);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomRunning, setIsCustomRunning] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied">("idle");
  const [customInput, setCustomInput] = useState("");
  const [runResult, setRunResult] = useState<ExecutionResponse | null>(null);
  const [submitResult, setSubmitResult] = useState<ExecutionResponse | null>(
    null,
  );
  const [customResult, setCustomResult] =
    useState<CustomExecutionResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const code = codeByLanguage[language] ?? "";
  const isCodeEmpty = code.trim().length === 0;

  const currentEditorLanguage = useMemo(
    () => MONACO_LANGUAGE[language],
    [language],
  );

  const lineCount = useMemo(
    () => (code.length === 0 ? 0 : code.split("\n").length),
    [code],
  );

  const characterCount = code.length;

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    setCodeByLanguage(getLanguageDrafts(problemSlug, starterCode));
    setRunResult(null);
    setSubmitResult(null);
    setCustomResult(null);
    setCustomInput("");
    setErrorMessage(null);
    setLanguage("python");
  }, [problemSlug, starterCode]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      getDraftStorageKey(problemSlug, language),
      code,
    );
  }, [problemSlug, language, code]);

  const onCodeChange = (value: string | undefined) => {
    const nextCode = value ?? "";
    setCodeByLanguage((previous) => ({
      ...previous,
      [language]: nextCode,
    }));
    setRunResult(null);
    setSubmitResult(null);
    setCustomResult(null);
    setErrorMessage(null);
  };

  const runCode = useCallback(async () => {
    if (!isAuthenticated) {
      setErrorMessage("Please login to run your code.");
      return;
    }

    if (isCodeEmpty) {
      setErrorMessage("Code editor is empty. Add your solution first.");
      return;
    }

    setIsRunning(true);
    setErrorMessage(null);
    setCustomResult(null);

    try {
      const response = await fetch(`/api/problems/${problemSlug}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language,
          sourceCode: code,
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        data: ExecutionResponse;
        error: string | null;
      };

      if (!payload.success) {
        throw new Error(payload.error ?? "Failed to run code");
      }

      setRunResult(payload.data);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to run code",
      );
    } finally {
      setIsRunning(false);
    }
  }, [code, isAuthenticated, isCodeEmpty, language, problemSlug]);

  const submitCode = useCallback(async () => {
    if (!allowSubmit) {
      setErrorMessage("Submission is disabled in sandbox mode.");
      return;
    }

    if (!isAuthenticated) {
      setErrorMessage("Please login to submit your solution.");
      return;
    }

    if (isCodeEmpty) {
      setErrorMessage("Code editor is empty. Add your solution first.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setCustomResult(null);

    try {
      const response = await fetch(`/api/problems/${problemSlug}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language,
          sourceCode: code,
          contestId: contestId ?? undefined,
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        data: ExecutionResponse;
        error: string | null;
      };

      if (!payload.success) {
        throw new Error(payload.error ?? "Failed to submit code");
      }

      setSubmitResult(payload.data);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to submit code",
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    allowSubmit,
    code,
    contestId,
    isAuthenticated,
    isCodeEmpty,
    language,
    problemSlug,
  ]);

  const runCustomInput = useCallback(async () => {
    if (!isAuthenticated) {
      setErrorMessage("Please login to run custom input.");
      return;
    }

    if (isCodeEmpty) {
      setErrorMessage("Code editor is empty. Add your solution first.");
      return;
    }

    setIsCustomRunning(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/problems/${problemSlug}/custom-run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language,
          sourceCode: code,
          stdin: customInput,
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        data: CustomExecutionResponse;
        error: string | null;
      };

      if (!payload.success) {
        throw new Error(payload.error ?? "Failed to run custom input");
      }

      setCustomResult(payload.data);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to run custom input",
      );
    } finally {
      setIsCustomRunning(false);
    }
  }, [code, customInput, isAuthenticated, isCodeEmpty, language, problemSlug]);

  const resetCurrentLanguageCode = () => {
    const defaultCode = starterCode[language] ?? "";

    setCodeByLanguage((previous) => ({
      ...previous,
      [language]: defaultCode,
    }));

    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        getDraftStorageKey(problemSlug, language),
        defaultCode,
      );
    }

    setRunResult(null);
    setSubmitResult(null);
    setCustomResult(null);
    setErrorMessage(null);
  };

  const copyCurrentCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus("copied");
      setTimeout(() => {
        setCopyStatus("idle");
      }, 1200);
    } catch {
      setErrorMessage("Unable to copy code to clipboard.");
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const activeElement = document.activeElement as HTMLElement | null;
      const isInsideMonaco = Boolean(activeElement?.closest(".monaco-editor"));
      const isFormControlFocused =
        activeElement instanceof HTMLInputElement ||
        activeElement instanceof HTMLTextAreaElement ||
        activeElement instanceof HTMLSelectElement ||
        Boolean(activeElement?.isContentEditable);

      if (isFormControlFocused && !isInsideMonaco) {
        return;
      }

      if (!(event.ctrlKey || event.metaKey) || event.key !== "Enter") {
        return;
      }

      event.preventDefault();

      if (event.shiftKey) {
        void submitCode();
        return;
      }

      void runCode();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [runCode, submitCode]);

  const hasRunStdout = runResult?.stdout.trim().length;
  const hasRunStderr = runResult?.stderr.trim().length;
  const hasRunCompileOutput = runResult?.compileOutput.trim().length;
  const hasCustomStdout = customResult?.stdout.trim().length;
  const hasCustomStderr = customResult?.stderr.trim().length;
  const hasCustomCompileOutput = customResult?.compileOutput.trim().length;

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-[#222] bg-white/5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-zinc-400">Language</span>
            <select
              aria-label="Select programming language"
              className="rounded-lg border border-[#333] bg-black px-2 py-1 text-sm text-zinc-100"
              value={language}
              onChange={(event) => {
                setLanguage(event.target.value as SupportedLanguage);
                setRunResult(null);
                setSubmitResult(null);
                setCustomResult(null);
                setErrorMessage(null);
              }}
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <option key={item} value={item}>
                  {LANGUAGE_LABELS[item]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={runCode}
              disabled={
                !isAuthenticated || isCodeEmpty || isRunning || isSubmitting
              }
              className="rounded-full border border-[#814ac8]/40 bg-[#814ac8]/20 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunning ? "Running..." : "Run Samples"}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={runCustomInput}
              disabled={
                !isAuthenticated ||
                isCodeEmpty ||
                isCustomRunning ||
                isRunning ||
                isSubmitting
              }
              className="rounded-full border border-[#df7afe]/40 bg-[#df7afe]/15 px-4 py-2 text-sm font-semibold text-[#f2b8ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCustomRunning ? "Running Custom..." : "Run Custom"}
            </motion.button>

            {allowSubmit ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={submitCode}
                disabled={
                  !isAuthenticated || isCodeEmpty || isRunning || isSubmitting
                }
                className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#814ac8]/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </motion.button>
            ) : (
              <span className="text-xs text-zinc-500">Sandbox mode</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#222] pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetCurrentLanguageCode}
              className="rounded-full border border-[#333] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10"
            >
              Reset Template
            </button>
            <button
              type="button"
              onClick={() => {
                void copyCurrentCode();
              }}
              className="rounded-full border border-[#333] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10"
            >
              {copyStatus === "copied" ? "Copied!" : "Copy Code"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFocusMode((previous) => !previous);
              }}
              className="rounded-full border border-[#333] px-3 py-1 text-xs text-zinc-200 hover:bg-white/10"
            >
              {isFocusMode ? "Exit Focus" : "Focus Mode"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
            <span>{lineCount} lines</span>
            <span>{characterCount} chars</span>
            <span>Ctrl+Enter Run · Ctrl+Shift+Enter Submit</span>
          </div>
        </div>
      </div>

      {!isAuthenticated ? (
        <p className="text-xs text-zinc-500">
          Login required to run and submit code.
        </p>
      ) : (
        <p className="text-xs text-zinc-500">
          Draft auto-save is active for each language.
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#222]">
        <Editor
          height={isFocusMode ? "70vh" : "460px"}
          language={currentEditorLanguage}
          value={code}
          onChange={onCodeChange}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            smoothScrolling: true,
            fontFamily: "var(--font-figtree)",
            automaticLayout: true,
            lineNumbers: "on",
            tabSize: 2,
            wordWrap: "on",
            scrollBeyondLastLine: false,
          }}
          theme="vs-dark"
        />
      </div>

      <div className="rounded-xl border border-[#222] bg-white/5 p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-white">Custom Input Arena</p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={runCustomInput}
            disabled={
              !isAuthenticated ||
              isCodeEmpty ||
              isCustomRunning ||
              isRunning ||
              isSubmitting
            }
            className="rounded-full border border-[#df7afe]/40 bg-[#df7afe]/15 px-4 py-2 text-xs font-semibold text-[#f2b8ff] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isCustomRunning ? "Running..." : "Run With Custom Input"}
          </motion.button>
        </div>

        <textarea
          aria-label="Custom input"
          value={customInput}
          onChange={(event) => {
            setCustomInput(event.target.value);
          }}
          placeholder="Paste your test case input here..."
          className="min-h-28 w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 font-mono text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
        />

        <p className="mt-2 text-xs text-zinc-500">
          CP tip: keep sample + tricky edge cases ready and verify quickly
          before submit.
        </p>

        {customResult ? (
          <div className="mt-3 space-y-2 rounded-xl border border-[#222] bg-black/55 p-3">
            <p
              className={cn(
                "text-sm font-semibold",
                VERDICT_STYLE[customResult.verdict],
              )}
            >
              Custom Run: {getVerdictLabel(customResult.verdict)} ·{" "}
              {customResult.statusDescription}
            </p>
            <p className="text-xs text-zinc-400">
              {customResult.runtimeMs} ms · {customResult.memoryKb} KB
            </p>

            {hasCustomStdout ? (
              <div>
                <p className="text-xs text-zinc-500">stdout</p>
                <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-[#222] bg-black p-2 text-xs text-emerald-200">
                  {customResult.stdout}
                </pre>
              </div>
            ) : null}

            {hasCustomStderr ? (
              <div>
                <p className="text-xs text-zinc-500">stderr</p>
                <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-xs text-rose-200">
                  {customResult.stderr}
                </pre>
              </div>
            ) : null}

            {hasCustomCompileOutput ? (
              <div>
                <p className="text-xs text-zinc-500">compile output</p>
                <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-pink-500/30 bg-pink-500/5 p-2 text-xs text-pink-200">
                  {customResult.compileOutput}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {errorMessage}
        </div>
      ) : null}

      {runResult ? (
        <div className="rounded-xl border border-[#222] bg-white/5 p-4">
          <p className="text-sm text-zinc-400">Run Result</p>
          <p
            className={cn(
              "text-lg font-semibold",
              VERDICT_STYLE[runResult.verdict],
            )}
          >
            {getVerdictLabel(runResult.verdict)}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Passed {runResult.passedTests}/{runResult.totalTests} ·{" "}
            {runResult.runtimeMs} ms · {runResult.memoryKb} KB
          </p>

          {runResult.testResults && runResult.testResults.length > 0 ? (
            <div className="mt-3 space-y-2">
              {runResult.testResults.slice(0, 3).map((testCase, index) => (
                <div
                  key={`${testCase.input}-${index}`}
                  className="rounded-lg border border-[#222] bg-black/55 p-2"
                >
                  <p
                    className={cn(
                      "text-xs font-semibold",
                      VERDICT_STYLE[testCase.verdict],
                    )}
                  >
                    Case {index + 1} · {testCase.statusDescription}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">Input</p>
                  <pre className="max-h-20 overflow-auto text-xs text-zinc-300">
                    {testCase.input}
                  </pre>
                  <p className="mt-1 text-[11px] text-zinc-500">Expected</p>
                  <pre className="max-h-20 overflow-auto text-xs text-zinc-300">
                    {testCase.expectedOutput}
                  </pre>
                  <p className="mt-1 text-[11px] text-zinc-500">Actual</p>
                  <pre className="max-h-20 overflow-auto text-xs text-zinc-300">
                    {testCase.actualOutput || "(empty)"}
                  </pre>
                </div>
              ))}
            </div>
          ) : null}

          {hasRunStdout ? (
            <div className="mt-3">
              <p className="text-xs text-zinc-500">stdout</p>
              <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-[#222] bg-black p-2 text-xs text-emerald-200">
                {runResult.stdout}
              </pre>
            </div>
          ) : null}

          {hasRunStderr ? (
            <div className="mt-3">
              <p className="text-xs text-zinc-500">stderr</p>
              <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-xs text-rose-200">
                {runResult.stderr}
              </pre>
            </div>
          ) : null}

          {hasRunCompileOutput ? (
            <div className="mt-3">
              <p className="text-xs text-zinc-500">compile output</p>
              <pre className="mt-1 max-h-40 overflow-auto rounded-lg border border-pink-500/30 bg-pink-500/5 p-2 text-xs text-pink-200">
                {runResult.compileOutput}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}

      {allowSubmit && submitResult ? (
        <div className="rounded-xl border border-[#222] bg-white/5 p-4">
          <p className="text-sm text-zinc-400">Submission Verdict</p>
          <p
            className={cn(
              "text-lg font-semibold",
              VERDICT_STYLE[submitResult.verdict],
            )}
          >
            {getVerdictLabel(submitResult.verdict)}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Passed {submitResult.passedTests}/{submitResult.totalTests} ·{" "}
            {submitResult.runtimeMs} ms · {submitResult.memoryKb} KB
          </p>

          {typeof submitResult.awardedPoints === "number" &&
          submitResult.awardedPoints > 0 ? (
            <p className="mt-2 text-sm text-[#df7afe]">
              +{submitResult.awardedPoints} points earned · current streak{" "}
              {submitResult.streak ?? 0}
            </p>
          ) : null}

          {(submitResult.badges ?? []).length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {submitResult.badges?.map((badge) => (
                <span
                  key={badge}
                  className="rounded-full border border-[#814ac8]/40 bg-[#814ac8]/15 px-2 py-1 text-xs text-[#df7afe]"
                >
                  🏅 {badge}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
