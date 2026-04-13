import {
  ContentType,
  Difficulty,
  ParticipationMode,
  PrismaClient,
  TagCategory,
  Verdict,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const MAX_SEED_ATTEMPTS = 6;

type TestCase = {
  input: string;
  output: string;
};

const COLLEGES = [
  "IIT Delhi",
  "IIT Bombay",
  "IIT Madras",
  "NIT Trichy",
  "BITS Pilani",
  "VIT Vellore",
  "DTU Delhi",
  "IIIT Hyderabad",
];

const TOPICS = [
  "Array",
  "String",
  "Linked List",
  "Stack",
  "Queue",
  "Tree",
  "Graph",
  "Dynamic Programming",
  "Greedy",
  "Binary Search",
  "Two Pointers",
  "Sliding Window",
  "Heap",
  "Backtracking",
  "Bit Manipulation",
];

const COMPANIES = [
  "Amazon",
  "Google",
  "Microsoft",
  "Uber",
  "Flipkart",
  "Adobe",
  "Atlassian",
  "Goldman Sachs",
  "Walmart",
  "Paytm",
  "Razorpay",
  "Swiggy",
];

const BADGES = [
  {
    key: "streak_10",
    name: "10-Day Streak",
    description: "Solved at least 1 problem for 10 days in a row.",
    icon: "🔥",
  },
  {
    key: "solved_50",
    name: "Half Century",
    description: "Solved 50 problems.",
    icon: "🏏",
  },
  {
    key: "solved_100",
    name: "Century",
    description: "Solved 100 problems.",
    icon: "💯",
  },
  {
    key: "contest_rookie",
    name: "Contest Rookie",
    description: "Participated in the first contest.",
    icon: "🏁",
  },
];

const STARTER_CODE = {
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  int n;
  if (!(cin >> n)) {
    return 0;
  }

  long long sum = 0;
  for (int i = 0; i < n; ++i) {
    long long value;
    cin >> value;
    sum += value;
  }

  cout << sum << "\\n";
  return 0;
}
`,
  java: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    Scanner scanner = new Scanner(System.in);
    if (!scanner.hasNextInt()) {
      return;
    }

    int n = scanner.nextInt();
    long sum = 0L;
    for (int i = 0; i < n; i++) {
      sum += scanner.nextLong();
    }

    System.out.println(sum);
  }
}
`,
  python: `def solve() -> None:
    try:
        n = int(input().strip())
    except Exception:
        return

    arr = list(map(int, input().split()))
    print(sum(arr[:n]))


if __name__ == "__main__":
    solve()
`,
  javascript: `function solve(input) {
  const tokens = input.trim().split(/\s+/).map(Number);
  if (tokens.length === 0) return "";

  const n = tokens[0];
  let sum = 0;
  for (let i = 1; i <= n; i++) {
    sum += tokens[i] ?? 0;
  }

  return String(sum);
}

const fs = require("fs");
const input = fs.readFileSync(0, "utf8");
const output = solve(input);
if (output.length > 0) {
  console.log(output);
}
`,
};

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function difficultyPoints(difficulty: Difficulty): number {
  switch (difficulty) {
    case Difficulty.EASY:
      return 10;
    case Difficulty.MEDIUM:
      return 20;
    case Difficulty.HARD:
      return 30;
    default:
      return 0;
  }
}

function buildTests(seed: number): {
  sampleTests: TestCase[];
  hiddenTests: TestCase[];
} {
  const a = seed + 2;
  const b = seed + 7;
  const c = seed + 11;
  const d = seed + 20;

  const sampleTests: TestCase[] = [
    {
      input: "5\n1 2 3 4 5\n",
      output: "15\n",
    },
    {
      input: `3\n${a} ${b} ${c}\n`,
      output: `${a + b + c}\n`,
    },
  ];

  const hiddenTests: TestCase[] = [
    {
      input: `4\n${a} ${b} ${c} ${d}\n`,
      output: `${a + b + c + d}\n`,
    },
    {
      input: "6\n100 -20 10 2 8 0\n",
      output: "100\n",
    },
    {
      input: "1\n999\n",
      output: "999\n",
    },
  ];

  return {
    sampleTests,
    hiddenTests,
  };
}

async function seedBaseData() {
  process.stdout.write("[seed] base data...\n");
  for (const collegeName of COLLEGES) {
    await prisma.college.upsert({
      where: { name: collegeName },
      update: {},
      create: { name: collegeName },
    });
  }

  const topicTags = TOPICS.map((name) => ({
    name,
    category: TagCategory.TOPIC,
  }));
  const companyTags = COMPANIES.map((name) => ({
    name,
    category: TagCategory.COMPANY,
  }));
  const conceptTags = [
    { name: "Interview", category: TagCategory.CONCEPT },
    { name: "Placement", category: TagCategory.CONCEPT },
    { name: "Mock Test", category: TagCategory.CONCEPT },
    { name: "Campus", category: TagCategory.CONCEPT },
  ];

  for (const tag of [...topicTags, ...companyTags, ...conceptTags]) {
    await prisma.tag.upsert({
      where: { name: tag.name },
      update: { category: tag.category },
      create: tag,
    });
  }

  for (const badge of BADGES) {
    await prisma.badge.upsert({
      where: { key: badge.key },
      update: {
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
      },
      create: badge,
    });
  }
}

async function seedUsers() {
  process.stdout.write("[seed] users...\n");
  const colleges = await prisma.college.findMany();
  const collegeMap = new Map(
    colleges.map((college) => [college.name, college.id]),
  );
  const passwordHash = await bcrypt.hash("password123", 10);

  const users = [
    {
      name: "Aarav Sharma",
      email: "aarav@placementprep.dev",
      handle: "aarav_codes",
      college: "IIT Delhi",
    },
    {
      name: "Priya Nair",
      email: "priya@placementprep.dev",
      handle: "debugging_priya",
      college: "NIT Trichy",
    },
    {
      name: "Kabir Singh",
      email: "kabir@placementprep.dev",
      handle: "kabir_ace",
      college: "BITS Pilani",
    },
    {
      name: "Sneha Verma",
      email: "sneha@placementprep.dev",
      handle: "sneha_dp",
      college: "IIIT Hyderabad",
    },
    {
      name: "Rohan Patel",
      email: "rohan@placementprep.dev",
      handle: "rohan_stack",
      college: "VIT Vellore",
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        handle: user.handle,
        collegeId: collegeMap.get(user.college),
        passwordHash,
      },
      create: {
        name: user.name,
        email: user.email,
        handle: user.handle,
        passwordHash,
        collegeId: collegeMap.get(user.college),
      },
    });
  }
}

async function seedProblems() {
  process.stdout.write("[seed] problems (1..250)...\n");
  const tags = await prisma.tag.findMany();
  const tagByName = new Map(tags.map((tag) => [tag.name, tag.id]));
  const pendingProblemTags: Array<{ problemId: string; tagId: string }> = [];

  const difficulties: Difficulty[] = [
    Difficulty.EASY,
    Difficulty.MEDIUM,
    Difficulty.HARD,
  ];

  for (let index = 1; index <= 250; index += 1) {
    const topic = TOPICS[(index - 1) % TOPICS.length];
    const secondaryTopic = TOPICS[(index + 2) % TOPICS.length];
    const companyA = COMPANIES[(index - 1) % COMPANIES.length];
    const companyB = COMPANIES[(index + 4) % COMPANIES.length];
    const difficulty = difficulties[(index - 1) % difficulties.length];

    const slug = `placement-problem-${index}`;
    const title = `${topic} Interview Challenge ${index}`;
    const { sampleTests, hiddenTests } = buildTests(index);

    const problem = await prisma.problem.upsert({
      where: { slug },
      update: {
        title,
        description: `Given an integer array, return the sum of all numbers. This is a warm-up style placement question focused on **${topic}**.`,
        inputFormat:
          "First line contains n. Second line contains n space-separated integers.",
        outputFormat: "Print a single integer denoting the sum.",
        constraints: "1 <= n <= 1e5, -1e9 <= arr[i] <= 1e9",
        hints: "Use a linear pass and 64-bit integer.",
        difficulty,
        companies: [companyA, companyB],
        topics: [topic, secondaryTopic],
        isPlacementCurated: true,
        starterCode: STARTER_CODE,
        sampleTests,
        hiddenTests,
      },
      create: {
        slug,
        title,
        description: `Given an integer array, return the sum of all numbers. This is a warm-up style placement question focused on **${topic}**.`,
        inputFormat:
          "First line contains n. Second line contains n space-separated integers.",
        outputFormat: "Print a single integer denoting the sum.",
        constraints: "1 <= n <= 1e5, -1e9 <= arr[i] <= 1e9",
        hints: "Use a linear pass and 64-bit integer.",
        difficulty,
        companies: [companyA, companyB],
        topics: [topic, secondaryTopic],
        isPlacementCurated: true,
        starterCode: STARTER_CODE,
        sampleTests,
        hiddenTests,
      },
    });

    await prisma.editorial.upsert({
      where: { problemId: problem.id },
      update: {
        markdown: `## Intuition

We only need the total sum, so a single traversal is optimal.

## Approach

1. Read \`n\`.
2. Iterate over \`n\` integers.
3. Accumulate in a 64-bit integer.
4. Print the result.

## Complexity

- Time: **O(n)**
- Space: **O(1)**

This is commonly asked in online assessments to validate I/O + loop basics before advanced DSA rounds.
`,
      },
      create: {
        problemId: problem.id,
        markdown: `## Intuition

We only need the total sum, so a single traversal is optimal.

## Approach

1. Read \`n\`.
2. Iterate over \`n\` integers.
3. Accumulate in a 64-bit integer.
4. Print the result.

## Complexity

- Time: **O(n)**
- Space: **O(1)**

This is commonly asked in online assessments to validate I/O + loop basics before advanced DSA rounds.
`,
      },
    });

    const tagNames = [
      topic,
      secondaryTopic,
      companyA,
      "Placement",
      "Interview",
    ];

    for (const tagName of tagNames) {
      const tagId = tagByName.get(tagName);
      if (!tagId) {
        continue;
      }

      pendingProblemTags.push({
        problemId: problem.id,
        tagId,
      });
    }

    if (pendingProblemTags.length >= 125) {
      await prisma.problemTag.createMany({
        data: pendingProblemTags.splice(0, pendingProblemTags.length),
        skipDuplicates: true,
      });
    }

    if (index % 25 === 0) {
      process.stdout.write(`[seed] problems upserted: ${index}/250\n`);
    }
  }

  if (pendingProblemTags.length > 0) {
    await prisma.problemTag.createMany({
      data: pendingProblemTags,
      skipDuplicates: true,
    });
  }
}

async function seedContestsAndParticipation() {
  process.stdout.write("[seed] contests...\n");
  const problems = await prisma.problem.findMany({
    orderBy: { slug: "asc" },
    take: 12,
  });

  if (problems.length < 12) {
    return;
  }

  const now = new Date();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  const contests = [
    {
      slug: "weekly-sprint-01",
      title: "Weekly Sprint 01",
      description:
        "A mixed difficulty sprint focused on campus placement coding rounds.",
      startAt: new Date(now.getTime() - hour),
      endAt: new Date(now.getTime() + hour),
      durationMinutes: 120,
      problemIndexes: [0, 1, 2, 3],
    },
    {
      slug: "weekend-placement-mock",
      title: "Weekend Placement Mock",
      description: "Simulated placement test with topic-wise progression.",
      startAt: new Date(now.getTime() + day),
      endAt: new Date(now.getTime() + day + 2 * hour),
      durationMinutes: 120,
      problemIndexes: [4, 5, 6, 7],
    },
    {
      slug: "virtual-dsa-cup",
      title: "Virtual DSA Cup",
      description: "Past contest available for virtual participation.",
      startAt: new Date(now.getTime() - 7 * day),
      endAt: new Date(now.getTime() - 7 * day + 2 * hour),
      durationMinutes: 120,
      problemIndexes: [8, 9, 10, 11],
    },
  ];

  for (const contestInput of contests) {
    const contest = await prisma.contest.upsert({
      where: { slug: contestInput.slug },
      update: {
        title: contestInput.title,
        description: contestInput.description,
        startAt: contestInput.startAt,
        endAt: contestInput.endAt,
        durationMinutes: contestInput.durationMinutes,
      },
      create: {
        slug: contestInput.slug,
        title: contestInput.title,
        description: contestInput.description,
        startAt: contestInput.startAt,
        endAt: contestInput.endAt,
        durationMinutes: contestInput.durationMinutes,
      },
    });

    for (
      let orderIndex = 0;
      orderIndex < contestInput.problemIndexes.length;
      orderIndex += 1
    ) {
      const index = contestInput.problemIndexes[orderIndex];
      const problem = problems[index];

      await prisma.contestProblem.upsert({
        where: {
          contestId_problemId: {
            contestId: contest.id,
            problemId: problem.id,
          },
        },
        update: {
          orderIndex,
          points: 100 + orderIndex * 25,
        },
        create: {
          contestId: contest.id,
          problemId: problem.id,
          orderIndex,
          points: 100 + orderIndex * 25,
        },
      });
    }
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    take: 4,
  });
  const liveContest = await prisma.contest.findUnique({
    where: { slug: "weekly-sprint-01" },
  });

  if (!liveContest) {
    return;
  }

  for (let index = 0; index < users.length; index += 1) {
    const user = users[index];
    await prisma.contestParticipation.upsert({
      where: {
        userId_contestId_mode: {
          userId: user.id,
          contestId: liveContest.id,
          mode: ParticipationMode.LIVE,
        },
      },
      update: {
        score: 150 + index * 70,
        penalty: index * 8,
      },
      create: {
        userId: user.id,
        contestId: liveContest.id,
        mode: ParticipationMode.LIVE,
        score: 150 + index * 70,
        penalty: index * 8,
      },
    });
  }
}

async function seedContent() {
  process.stdout.write("[seed] content...\n");
  const newsItems = [
    {
      slug: "india-tech-hiring-outlook-2026",
      title: "India Tech Hiring Outlook 2026",
      summary:
        "Key hiring trends and demand areas for software roles in India.",
      sourceUrl: "https://news.ycombinator.com/",
      markdown:
        "Companies are actively hiring for backend, AI infra, and full-stack roles. Focus on DSA + system design combinations.",
    },
    {
      slug: "backend-interview-patterns",
      title: "Backend Interview Patterns You Should Practice",
      summary:
        "Common coding and design patterns seen in modern backend interviews.",
      sourceUrl: "https://dev.to/",
      markdown:
        "Revise hash maps, graph traversal, sliding windows, and SQL indexing basics before interview week.",
    },
    {
      slug: "resume-screening-mistakes",
      title: "Top Resume Screening Mistakes Freshers Make",
      summary: "A shortlist of issues that reduce callback rates.",
      sourceUrl: "https://newsapi.org/",
      markdown:
        "Keep resume concise, measurable, and ATS-friendly. Add quantified impact wherever possible.",
    },
  ];

  for (const item of newsItems) {
    await prisma.contentItem.upsert({
      where: { slug: item.slug },
      update: {
        type: ContentType.NEWS,
        title: item.title,
        summary: item.summary,
        sourceUrl: item.sourceUrl,
        markdown: item.markdown,
      },
      create: {
        type: ContentType.NEWS,
        slug: item.slug,
        title: item.title,
        summary: item.summary,
        sourceUrl: item.sourceUrl,
        markdown: item.markdown,
      },
    });
  }

  const guides = [
    {
      slug: "90-day-dsa-roadmap",
      type: ContentType.ROADMAP,
      title: "90-Day DSA Roadmap",
      summary: "Structured 3-month prep plan for placements.",
      markdown:
        "Week 1-4 arrays/strings, week 5-8 trees/graphs, week 9-12 DP + mocks. Solve, revise, and reflect every day.",
    },
    {
      slug: "amazon-sde-1-guide",
      type: ContentType.COMPANY_GUIDE,
      title: "Amazon SDE-1 Prep Guide",
      summary: "Topics and pattern priorities for Amazon interviews.",
      markdown:
        "Prioritize arrays, binary trees, heaps, and behavioral examples using STAR format.",
    },
    {
      slug: "ats-resume-checklist",
      type: ContentType.RESUME_TIPS,
      title: "ATS Resume Checklist for Freshers",
      summary: "Checklist to increase shortlisting chances.",
      markdown:
        "Keep one page, include skills section, project outcomes, and remove generic objective statements.",
    },
  ];

  for (const item of guides) {
    await prisma.contentItem.upsert({
      where: { slug: item.slug },
      update: {
        type: item.type,
        title: item.title,
        summary: item.summary,
        markdown: item.markdown,
      },
      create: {
        slug: item.slug,
        type: item.type,
        title: item.title,
        summary: item.summary,
        markdown: item.markdown,
      },
    });
  }
}

async function seedSubmissionsAndStats() {
  process.stdout.write("[seed] submissions and stats...\n");
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  const problems = await prisma.problem.findMany({
    orderBy: { slug: "asc" },
    take: 60,
    select: {
      id: true,
      difficulty: true,
    },
  });

  const existingSubmissionCount = await prisma.submission.count();
  if (existingSubmissionCount === 0) {
    for (let userIndex = 0; userIndex < users.length; userIndex += 1) {
      const user = users[userIndex];
      const solvedTarget = 12 + userIndex * 6;
      let points = 0;

      for (let index = 0; index < solvedTarget; index += 1) {
        const problem = problems[index % problems.length];
        points += difficultyPoints(problem.difficulty);

        await prisma.submission.create({
          data: {
            userId: user.id,
            problemId: problem.id,
            language: "python",
            sourceCode: "print(sum(map(int, input().split())))",
            verdict: Verdict.AC,
            runtimeMs: 40 + (index % 10),
            memoryKb: 14000 + index * 10,
            passedTests: 3,
            totalTests: 3,
          },
        });
      }

      for (let index = 0; index < 3; index += 1) {
        const problem = problems[(index + 20) % problems.length];
        await prisma.submission.create({
          data: {
            userId: user.id,
            problemId: problem.id,
            language: "cpp",
            sourceCode: "// wrong attempt",
            verdict: Verdict.WA,
            runtimeMs: 25,
            memoryKb: 12000,
            passedTests: 1,
            totalTests: 3,
          },
        });
      }

      const streak = Math.min(7 + userIndex * 2, 16);
      await prisma.user.update({
        where: { id: user.id },
        data: {
          points,
          streak,
          longestStreak: streak,
          lastSolvedDate: new Date(),
        },
      });
    }
  }

  const now = new Date();
  for (let userIndex = 0; userIndex < users.length; userIndex += 1) {
    const user = users[userIndex];
    for (let dayOffset = 0; dayOffset < 120; dayOffset += 1) {
      const date = startOfUtcDay(
        new Date(now.getTime() - dayOffset * 24 * 60 * 60 * 1000),
      );
      const solvedCount = dayOffset % (userIndex + 3) === 0 ? 1 : 0;
      const pointsEarned = solvedCount * (10 + userIndex * 5);

      await prisma.userDailyStat.upsert({
        where: {
          userId_date: {
            userId: user.id,
            date,
          },
        },
        update: {
          solvedCount,
          pointsEarned,
        },
        create: {
          userId: user.id,
          date,
          solvedCount,
          pointsEarned,
        },
      });
    }
  }

  const streakBadge = await prisma.badge.findUnique({
    where: { key: "streak_10" },
  });
  const solvedBadge = await prisma.badge.findUnique({
    where: { key: "solved_50" },
  });

  if (!streakBadge || !solvedBadge) {
    return;
  }

  for (const user of users.slice(0, 3)) {
    await prisma.userBadge.upsert({
      where: {
        userId_badgeId: {
          userId: user.id,
          badgeId: streakBadge.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        badgeId: streakBadge.id,
      },
    });
  }

  await prisma.userBadge.upsert({
    where: {
      userId_badgeId: {
        userId: users[0].id,
        badgeId: solvedBadge.id,
      },
    },
    update: {},
    create: {
      userId: users[0].id,
      badgeId: solvedBadge.id,
    },
  });
}

async function seedDiscussions() {
  process.stdout.write("[seed] discussions...\n");
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    take: 2,
  });
  const problems = await prisma.problem.findMany({
    orderBy: { slug: "asc" },
    take: 5,
  });

  if (users.length < 2 || problems.length === 0) {
    return;
  }

  for (let index = 0; index < problems.length; index += 1) {
    const problem = problems[index];
    const content =
      index % 2 === 0
        ? "Great warm-up! Can this be solved with streaming input for huge files?"
        : "I used Python and passed all tests. Watch out for integer overflow in C++.";

    const topPost =
      (await prisma.discussionPost.findFirst({
        where: {
          problemId: problem.id,
          userId: users[0].id,
          parentId: null,
          content,
        },
      })) ??
      (await prisma.discussionPost.create({
        data: {
          problemId: problem.id,
          userId: users[0].id,
          content,
        },
      }));

    const existingReply = await prisma.discussionPost.findFirst({
      where: {
        problemId: problem.id,
        userId: users[1].id,
        parentId: topPost.id,
        content: "Yes, buffered input + long long is enough for this one.",
      },
    });

    if (!existingReply) {
      await prisma.discussionPost.create({
        data: {
          problemId: problem.id,
          userId: users[1].id,
          parentId: topPost.id,
          content: "Yes, buffered input + long long is enough for this one.",
        },
      });
    }
  }
}

function isTransientConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("can't reach database server") ||
    message.includes("p1001") ||
    message.includes("connection")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function runSeedWithRetry(): Promise<void> {
  for (let attempt = 1; attempt <= MAX_SEED_ATTEMPTS; attempt += 1) {
    try {
      process.stdout.write(`[seed] attempt ${attempt}/${MAX_SEED_ATTEMPTS}\n`);
      await main();
      return;
    } catch (error: unknown) {
      if (!isTransientConnectionError(error) || attempt === MAX_SEED_ATTEMPTS) {
        throw error;
      }

      const waitMs = attempt * 5000;
      process.stdout.write(
        `[seed] transient DB error on attempt ${attempt}. Retrying in ${waitMs / 1000}s...\n`,
      );

      await prisma.$disconnect().catch(() => undefined);
      await sleep(waitMs);
    }
  }
}

async function main() {
  process.stdout.write("[seed] start\n");
  await seedBaseData();
  await seedUsers();
  await seedProblems();
  await seedContestsAndParticipation();
  await seedContent();
  await seedSubmissionsAndStats();
  await seedDiscussions();
  process.stdout.write("[seed] done\n");
}

runSeedWithRetry()
  .catch((error: unknown) => {
    if (error instanceof Error) {
      process.stderr.write(`Seed failed: ${error.message}\n`);
      process.stderr.write(`${error.stack ?? ""}\n`);
    } else {
      process.stderr.write("Seed failed with unknown error\n");
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
