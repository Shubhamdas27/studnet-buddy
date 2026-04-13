"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";

import { GlassCard } from "@/components/ui/glass-card";

const LOGIN_FALLBACK_URL = "/problems";

function sanitizeCallbackUrl(rawCallbackUrl: string | null): string {
  if (!rawCallbackUrl) {
    return LOGIN_FALLBACK_URL;
  }

  if (!rawCallbackUrl.startsWith("/") || rawCallbackUrl.startsWith("//")) {
    return LOGIN_FALLBACK_URL;
  }

  return rawCallbackUrl;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (response?.error) {
        setError("Invalid email or password");
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center">
      <GlassCard className="w-full p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-white">Welcome back 👋</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Login to continue your streak and submissions.
        </p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm text-zinc-300">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
            />
          </label>

          <label className="block text-sm text-zinc-300">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
            />
          </label>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-xl bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2.5 font-semibold text-white disabled:opacity-60"
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-4 text-sm text-zinc-400">
          New here?{" "}
          <Link
            href="/signup"
            className="font-medium text-[#df7afe] hover:text-[#f2b8ff]"
          >
            Create an account
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
