import { ContentType } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { getRequestIp, takeRateLimit } from "@/lib/rate-limit";

type LiveNewsItem = {
  title: string;
  summary: string;
  sourceUrl: string;
  publishedAt: string;
  source: string;
};

async function fetchWithTimeout(
  url: string,
  timeoutMs = 6000,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchNewsApiArticles(): Promise<LiveNewsItem[]> {
  const apiKey = process.env.NEWSAPI_KEY;
  if (!apiKey) {
    return [];
  }

  let response: Response;
  try {
    response = await fetchWithTimeout(
      `https://newsapi.org/v2/top-headlines?country=in&category=technology&pageSize=12&apiKey=${apiKey}`,
      6000,
    );
  } catch {
    return [];
  }

  if (!response.ok) {
    return [];
  }

  const data = (await response.json()) as {
    articles?: Array<{
      title?: string;
      description?: string;
      url?: string;
      publishedAt?: string;
      source?: { name?: string };
    }>;
  };

  return (data.articles ?? [])
    .filter((article) => article.title && article.url)
    .map((article) => ({
      title: article.title ?? "Untitled",
      summary: article.description ?? "No description available.",
      sourceUrl: article.url ?? "",
      publishedAt: article.publishedAt ?? new Date().toISOString(),
      source: article.source?.name ?? "NewsAPI",
    }));
}

async function fetchHackerNewsArticles(): Promise<LiveNewsItem[]> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      "https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=10",
      6000,
    );
  } catch {
    return [];
  }

  if (!response.ok) {
    return [];
  }

  const data = (await response.json()) as {
    hits?: Array<{
      title?: string;
      story_text?: string;
      url?: string;
      created_at?: string;
      author?: string;
    }>;
  };

  return (data.hits ?? [])
    .filter((hit) => hit.title && hit.url)
    .map((hit) => ({
      title: hit.title ?? "Untitled",
      summary:
        hit.story_text?.slice(0, 200) ??
        "Tech discussion trending on HackerNews.",
      sourceUrl: hit.url ?? "",
      publishedAt: hit.created_at ?? new Date().toISOString(),
      source: `HN • ${hit.author ?? "community"}`,
    }));
}

export async function GET(request: Request) {
  try {
    const ip = getRequestIp(request);
    const newsRateLimit = takeRateLimit({
      key: `news:${ip}`,
      limit: 60,
      windowMs: 60_000,
    });

    if (!newsRateLimit.success) {
      return apiError("Rate limit exceeded. Please try again shortly.", 429);
    }

    const [seeded, newsApi, hackerNews] = await Promise.all([
      prisma.contentItem.findMany({
        where: {
          type: ContentType.NEWS,
        },
        orderBy: {
          publishedAt: "desc",
        },
        take: 20,
      }),
      fetchNewsApiArticles(),
      fetchHackerNewsArticles(),
    ]);

    const liveItems = [...newsApi, ...hackerNews];
    const dedup = new Set<string>();

    const merged = [
      ...liveItems.map((item) => ({
        ...item,
        slug: item.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 80),
        type: "LIVE",
      })),
      ...seeded.map((item) => ({
        slug: item.slug,
        title: item.title,
        summary: item.summary,
        sourceUrl: item.sourceUrl ?? "",
        publishedAt: item.publishedAt.toISOString(),
        source: "PlacementPrep",
        type: "SEEDED",
      })),
    ]
      .filter((item) => {
        if (!item.title) {
          return false;
        }

        const key = item.title.toLowerCase();
        if (dedup.has(key)) {
          return false;
        }

        dedup.add(key);
        return true;
      })
      .sort(
        (left, right) =>
          new Date(right.publishedAt).getTime() -
          new Date(left.publishedAt).getTime(),
      )
      .slice(0, 30);

    return apiSuccess(merged);
  } catch {
    return apiError("Failed to load news feed", 500);
  }
}
