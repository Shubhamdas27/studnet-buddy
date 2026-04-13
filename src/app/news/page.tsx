"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { GlassCard } from "@/components/ui/glass-card";

type NewsItem = {
  slug: string;
  title: string;
  summary: string;
  sourceUrl: string;
  publishedAt: string;
  source: string;
  type: "LIVE" | "SEEDED";
};

export default function NewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadNews = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/news", { cache: "no-store" });
        const payload = (await response.json()) as {
          success: boolean;
          data: NewsItem[];
          error: string | null;
        };

        if (!payload.success) {
          throw new Error(payload.error ?? "Failed to fetch news");
        }

        setItems(payload.data);
      } catch (fetchError: unknown) {
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Failed to fetch news",
        );
      } finally {
        setIsLoading(false);
      }
    };

    void loadNews();
  }, []);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="section-title">Daily Tech & Placement News</h1>
        <p className="text-sm text-zinc-400">
          Curated + live updates from tech feeds, hiring trends, and
          placement-focused resources.
        </p>
      </section>

      {isLoading ? (
        <p className="text-sm text-zinc-400">Loading latest updates...</p>
      ) : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <GlassCard key={item.slug} className="p-5">
            <p className="text-xs text-zinc-500">
              {item.source} ·{" "}
              {new Date(item.publishedAt).toLocaleDateString("en-IN")}
            </p>
            <h2 className="mt-2 text-lg font-semibold text-white">
              {item.title}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">{item.summary}</p>
            {item.sourceUrl ? (
              <Link
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex text-sm font-medium text-[#df7afe] hover:text-[#f3b7ff]"
              >
                Read Source ↗
              </Link>
            ) : null}
          </GlassCard>
        ))}
      </section>
    </div>
  );
}
