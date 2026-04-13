import { notFound } from "next/navigation";

import { CodeWorkspace } from "@/components/problem/code-workspace";
import { DiscussionBoard } from "@/components/problem/discussion-board";
import { DifficultyBadge } from "@/components/ui/difficulty-badge";
import { GlassCard } from "@/components/ui/glass-card";
import { getAuthSession } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { parseStarterCode, parseTestCases } from "@/lib/problem-json";
import { prisma } from "@/lib/prisma";

type ProblemDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<{
    contest?: string | string[];
  }>;
};

export default async function ProblemDetailPage({
  params,
  searchParams,
}: ProblemDetailPageProps) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const contestId = Array.isArray(resolvedSearchParams?.contest)
    ? resolvedSearchParams.contest[0]
    : resolvedSearchParams?.contest;

  const [problem, session] = await Promise.all([
    prisma.problem.findUnique({
      where: {
        slug,
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        editorial: {
          select: {
            markdown: true,
          },
        },
      },
    }),
    getAuthSession(),
  ]);

  if (!problem) {
    notFound();
  }

  const discussions = await prisma.discussionPost.findMany({
    where: {
      problemId: problem.id,
      parentId: null,
    },
    include: {
      user: {
        select: {
          handle: true,
          name: true,
        },
      },
      replies: {
        include: {
          user: {
            select: {
              handle: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
  });

  const starterCode = parseStarterCode(problem.starterCode);
  const sampleTests = parseTestCases(problem.sampleTests);
  const editorialHtml = renderMarkdown(
    problem.editorial?.markdown ?? "## Editorial coming soon",
  );

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="section-title">{problem.title}</h1>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>
        <div className="flex flex-wrap gap-2">
          {problem.tags.slice(0, 8).map((item) => (
            <span
              key={item.tag.name}
              className="rounded-full border border-[#333] bg-black/60 px-2.5 py-1 text-xs text-zinc-300"
            >
              {item.tag.name}
            </span>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.08fr_1fr]">
        <div className="space-y-4">
          <GlassCard className="space-y-4 p-5">
            <section>
              <h2 className="text-lg font-semibold text-white">
                Problem Statement
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                {problem.description}
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-300">
                Input Format
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                {problem.inputFormat}
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-300">
                Output Format
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                {problem.outputFormat}
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-300">
                Constraints
              </h3>
              <p className="mt-1 text-sm text-zinc-400">
                {problem.constraints}
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-300">
                Sample Tests
              </h3>
              <div className="mt-2 space-y-2">
                {sampleTests.map((testCase, index) => (
                  <div
                    key={`${testCase.input}-${index}`}
                    className="rounded-xl border border-[#222] bg-black/70 p-3"
                  >
                    <p className="text-xs text-zinc-500">Input</p>
                    <pre className="overflow-x-auto text-xs text-zinc-200">
                      {testCase.input}
                    </pre>
                    <p className="mt-2 text-xs text-zinc-500">Output</p>
                    <pre className="overflow-x-auto text-xs text-zinc-200">
                      {testCase.output}
                    </pre>
                  </div>
                ))}
              </div>
            </section>
          </GlassCard>

          <GlassCard className="p-5">
            <h2 className="text-lg font-semibold text-white">
              Official Editorial
            </h2>
            <div
              className="prose prose-invert mt-3 max-w-none prose-pre:border prose-pre:border-[#222] prose-pre:bg-black/70"
              dangerouslySetInnerHTML={{
                __html: editorialHtml,
              }}
            />
          </GlassCard>
        </div>

        <GlassCard className="p-4">
          <h2 className="mb-3 text-lg font-semibold text-white">Code Editor</h2>
          <CodeWorkspace
            problemSlug={problem.slug}
            starterCode={starterCode}
            isAuthenticated={Boolean(session?.user?.id)}
            contestId={contestId ?? null}
          />
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <h2 className="mb-4 text-lg font-semibold text-white">Discussion</h2>
        <DiscussionBoard
          problemSlug={problem.slug}
          canPost={Boolean(session?.user?.id)}
          initialPosts={discussions.map((post) => ({
            id: post.id,
            content: post.content,
            createdAt: post.createdAt.toISOString(),
            user: {
              handle: post.user.handle,
              name: post.user.name,
            },
            replies: post.replies.map((reply) => ({
              id: reply.id,
              content: reply.content,
              createdAt: reply.createdAt.toISOString(),
              user: {
                handle: reply.user.handle,
                name: reply.user.name,
              },
            })),
          }))}
        />
      </GlassCard>
    </div>
  );
}
