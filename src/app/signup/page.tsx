"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";

import { GlassCard } from "@/components/ui/glass-card";

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [handle, setHandle] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          handle,
          collegeName,
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        error: string | null;
      };

      if (!payload.success) {
        throw new Error(payload.error ?? "Failed to create account");
      }

      await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      router.push("/problems");
      router.refresh();
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to create account",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center">
      <GlassCard className="w-full p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-white">
          Create your PlacementPrep account
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Join your college leaderboard and start solving.
        </p>

        <form className="mt-6 grid gap-4" onSubmit={onSubmit}>
          <label className="block text-sm text-zinc-300">
            Full Name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
            />
          </label>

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

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-zinc-300">
              Handle
              <input
                type="text"
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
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
                minLength={8}
                className="mt-1 w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
              />
            </label>
          </div>

          <label className="block text-sm text-zinc-300">
            College Name
            <input
              type="text"
              value={collegeName}
              onChange={(event) => setCollegeName(event.target.value)}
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
            {isLoading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-4 text-sm text-zinc-400">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-medium text-[#df7afe] hover:text-[#f2b8ff]"
          >
            Login
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
