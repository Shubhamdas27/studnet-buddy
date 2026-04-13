import Link from "next/link";
import { notFound } from "next/navigation";

import { GlassCard } from "@/components/ui/glass-card";
import { renderMarkdown } from "@/lib/markdown";
import { prisma } from "@/lib/prisma";

type PlacementContentDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function PlacementContentDetailPage({
  params,
}: PlacementContentDetailPageProps) {
  const { slug } = await params;

  const content = await prisma.contentItem.findUnique({
    where: {
      slug,
    },
  });

  if (!content || content.type === "NEWS") {
    notFound();
  }

  const html = renderMarkdown(content.markdown);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/placement-hub"
          className="text-sm text-[#df7afe] hover:text-[#f2b8ff]"
        >
          ← Back to Placement Hub
        </Link>
      </div>

      <GlassCard className="p-6 sm:p-8">
        <h1 className="section-title">{content.title}</h1>
        <p className="mt-2 text-sm text-zinc-400">{content.summary}</p>

        <div
          className="prose prose-invert mt-6 max-w-none prose-pre:border prose-pre:border-[#222] prose-pre:bg-black/60"
          dangerouslySetInnerHTML={{
            __html: html,
          }}
        />
      </GlassCard>
    </div>
  );
}
