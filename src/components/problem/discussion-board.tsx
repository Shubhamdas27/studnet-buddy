"use client";

import { useState } from "react";

type DiscussionUser = {
  handle: string;
  name: string | null;
};

type DiscussionReply = {
  id: string;
  content: string;
  createdAt: string | Date;
  user: DiscussionUser;
};

type DiscussionPost = {
  id: string;
  content: string;
  createdAt: string | Date;
  user: DiscussionUser;
  replies: DiscussionReply[];
};

type DiscussionBoardProps = {
  problemSlug: string;
  initialPosts: DiscussionPost[];
  canPost: boolean;
};

function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function DiscussionBoard({
  problemSlug,
  initialPosts,
  canPost,
}: DiscussionBoardProps) {
  const [posts, setPosts] = useState<DiscussionPost[]>(initialPosts);
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canPost) {
      setError("Please login to post a discussion comment.");
      return;
    }

    const trimmed = content.trim();
    if (trimmed.length < 3) {
      setError("Comment must be at least 3 characters long.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/problems/${problemSlug}/discussions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: trimmed,
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        data: DiscussionPost;
        error: string | null;
      };

      if (!payload.success) {
        throw new Error(payload.error ?? "Failed to post discussion");
      }

      setPosts((previous) => [
        {
          ...payload.data,
          replies: [],
        },
        ...previous,
      ]);

      setContent("");
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Failed to post discussion",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-2xl border border-[#222] bg-white/5 p-4"
      >
        <h3 className="text-base font-semibold text-white">
          Join the discussion
        </h3>
        <textarea
          className="min-h-24 w-full rounded-xl border border-[#333] bg-black/70 px-3 py-2 text-sm text-zinc-100 outline-none ring-[#814ac8] transition focus:ring-2"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Share your approach, edge cases, or optimizations..."
        />
        <div className="flex items-center justify-between">
          {error ? (
            <p className="text-xs text-rose-300">{error}</p>
          ) : (
            <span className="text-xs text-zinc-500">
              Be kind and constructive.
            </span>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Posting..." : "Post"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded-2xl border border-[#222] bg-white/5 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-zinc-100">
                @{post.user.handle}{" "}
                <span className="text-zinc-500">
                  ({post.user.name ?? "Anonymous"})
                </span>
              </p>
              <p className="text-xs text-zinc-500">
                {formatDate(post.createdAt)}
              </p>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-300">
              {post.content}
            </p>

            {post.replies.length > 0 ? (
              <div className="mt-4 space-y-2 border-t border-[#222] pt-3">
                {post.replies.map((reply) => (
                  <div
                    key={reply.id}
                    className="rounded-xl border border-[#222] bg-black/50 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-zinc-300">
                        @{reply.user.handle}{" "}
                        <span className="text-zinc-500">
                          ({reply.user.name ?? "Anonymous"})
                        </span>
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {formatDate(reply.createdAt)}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-zinc-300">
                      {reply.content}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
