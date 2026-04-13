"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { GlassCard } from "@/components/ui/glass-card";

type FeatureItem = {
  title: string;
  description: string;
};

type RoadmapPhase = {
  title: string;
  duration: string;
  focus: string;
  checkpoint: string;
};

type Testimonial = {
  name: string;
  role: string;
  quote: string;
  outcome: string;
};

type FaqItem = {
  question: string;
  answer: string;
};

type PlanTeaser = {
  name: string;
  idealFor: string;
  perks: string[];
  cta: string;
  href: string;
  highlighted?: boolean;
};

const FEATURE_ITEMS: FeatureItem[] = [
  {
    title: "Competitive Coding Arena",
    description:
      "Multi-language editor, sample execution, custom input testing, and fast feedback.",
  },
  {
    title: "Placement-Oriented Questions",
    description:
      "250+ curated questions tagged by company, topic, and interview relevance.",
  },
  {
    title: "Contest + Leaderboard",
    description:
      "Practice under pressure, compare performance globally and college-wise.",
  },
  {
    title: "Progress Analytics",
    description:
      "Track submissions, streaks, solved heatmap, and improvement over time.",
  },
];

const SOCIAL_PROOF_CHIPS = [
  "Interview-first coding workflows",
  "Contest pressure simulation",
  "Company-focused prep tracks",
  "Daily momentum dashboard",
  "OA-ready custom input testing",
  "Guided revision loops",
];

const TRUST_METRICS = [
  {
    value: "250+",
    label: "Curated coding challenges",
  },
  {
    value: "4",
    label: "Execution languages",
  },
  {
    value: "24/7",
    label: "Anytime prep access",
  },
  {
    value: "1",
    label: "Unified placement workspace",
  },
];

const ABOUT_POINTS = [
  "Built specially for Indian college placement preparation workflows.",
  "Combines DSA practice, contest discipline, and interview prep content in one place.",
  "Designed to help beginners become consistent competitive coders with guided momentum.",
  "Focus on execution speed, accuracy, and repeatable problem-solving habits.",
];

const FLOW_STEPS = [
  {
    title: "Pick a Problem",
    detail: "Use filters for company, topic, difficulty, and tags.",
  },
  {
    title: "Code Like a Pro",
    detail: "Use custom input, quick run, shortcuts, and draft autosave.",
  },
  {
    title: "Submit + Analyze",
    detail: "Review verdicts, runtime, memory, and missed edge cases.",
  },
  {
    title: "Compete + Improve",
    detail: "Join contests, climb leaderboards, and maintain streaks.",
  },
];

const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    title: "Foundation Sprint",
    duration: "Week 1-2",
    focus:
      "Strengthen arrays, strings, hashing, recursion, and complexity basics.",
    checkpoint: "Complete 25 easy + 10 medium problems with notes.",
  },
  {
    title: "Pattern Accelerator",
    duration: "Week 3-5",
    focus: "Master sliding window, two pointers, stacks, trees, and graphs.",
    checkpoint: "Maintain a 60%+ medium acceptance streak.",
  },
  {
    title: "Interview Simulation",
    duration: "Week 6-7",
    focus:
      "Run timed contests, OA drills, and discuss trade-offs in solutions.",
    checkpoint: "Solve 3 full mock rounds under strict time limits.",
  },
  {
    title: "Placement Finisher",
    duration: "Week 8+",
    focus: "Target company-tagged sets, revise weak areas, and optimize speed.",
    checkpoint: "Build a personalized final revision sheet + daily streak.",
  },
];

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Aarav S.",
    role: "CSE Final Year · Delhi",
    quote:
      "The custom input runs and editor shortcuts changed how I practice. I started debugging faster and stopped panicking in timed rounds.",
    outcome: "Confidence boosted before OA rounds",
  },
  {
    name: "Riya M.",
    role: "ECE Pre-final Year · Pune",
    quote:
      "I finally had a plan instead of random problem solving. The roadmap cards kept me disciplined every week.",
    outcome: "Consistency streak improved",
  },
  {
    name: "Harsh T.",
    role: "Full Stack Aspirant · Bengaluru",
    quote:
      "Contest + submission review gave me clear feedback loops. I now track mistakes and revisit them with purpose.",
    outcome: "Better contest ranking trend",
  },
  {
    name: "Naina P.",
    role: "Campus Placement Prep · Jaipur",
    quote:
      "The platform feels built for placement prep, not generic coding noise. I know what to do each day.",
    outcome: "Structured prep workflow",
  },
];

const PLAN_TEASERS: PlanTeaser[] = [
  {
    name: "Starter",
    idealFor: "Beginners building fundamentals",
    perks: ["Core problems", "Basic analytics", "Practice streak tracking"],
    cta: "Start free",
    href: "/signup",
  },
  {
    name: "Placement Sprint",
    idealFor: "Students targeting upcoming placement season",
    perks: [
      "Roadmap-driven prep",
      "Contest-first practice rhythm",
      "Placement Hub guidance",
    ],
    cta: "Begin sprint",
    href: "/signup",
    highlighted: true,
  },
  {
    name: "Interview Edge",
    idealFor: "Learners revising for final interview rounds",
    perks: [
      "Company-focused sets",
      "Fast revision loops",
      "Mock round workflow",
    ],
    cta: "Explore prep hub",
    href: "/placement-hub",
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is this platform beginner friendly?",
    answer:
      "Yes. The roadmap starts with foundation topics and gradually increases difficulty so you can build confidence without getting overwhelmed.",
  },
  {
    question: "How is this different from random DSA sheets?",
    answer:
      "You get a structured flow: practice, run with custom input, submit, analyze mistakes, and revisit weak patterns with guided momentum.",
  },
  {
    question: "Can I prepare for timed online assessments here?",
    answer:
      "Absolutely. Use contests, shortcut-driven coding workflow, and timer-based problem sets to simulate OA pressure effectively.",
  },
  {
    question: "How much time should I practice daily?",
    answer:
      "A focused 60-90 minutes is enough when done consistently. The key is repeatable daily execution, not occasional marathon sessions.",
  },
  {
    question: "What if I get stuck often?",
    answer:
      "Use the feedback loop: inspect outputs, analyze wrong attempts, and maintain a mistake log. This process compounds faster than blind retries.",
  },
  {
    question: "Do I need contest experience before placements?",
    answer:
      "Not mandatory, but contest-style practice improves speed and composure. Even one timed round per week can significantly help interview performance.",
  },
];

export default function Home() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const prefersReducedMotion = useReducedMotion();

  const heroAnimation = (delay = 0) => ({
    initial: prefersReducedMotion ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.58, delay },
  });

  const revealAnimation = (delay = 0) => ({
    initial: prefersReducedMotion ? false : { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-70px" },
    transition: prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.48, delay },
  });

  return (
    <div className="space-y-14 pb-6">
      <section className="premium-panel relative overflow-hidden rounded-3xl border border-[#222] bg-black px-6 py-12 sm:px-10 sm:py-16">
        <div className="hero-gradient-mesh absolute inset-0 opacity-60" />
        <div className="hero-orb left-[-80px] top-[-120px] h-72 w-72 bg-[#814ac8]/30" />
        <div className="hero-orb hero-orb-delay right-[-80px] top-10 h-64 w-64 bg-[#df7afe]/25" />
        <div className="hero-orb bottom-[-100px] left-1/3 h-80 w-80 bg-[#6b8bff]/15" />

        <div className="relative z-10 grid gap-8 xl:grid-cols-[1.1fr_0.9fr] xl:items-center">
          <div className="space-y-6">
            <motion.p
              {...heroAnimation()}
              className="inline-flex rounded-full border border-[#814ac8]/40 bg-[#814ac8]/10 px-3 py-1 text-xs font-medium text-[#df7afe]"
            >
              Premium coding prep workspace for serious placement goals 🚀
            </motion.p>

            <motion.h1
              {...heroAnimation(0.1)}
              className="text-balance text-4xl font-bold leading-tight text-white sm:text-5xl"
            >
              Become a{" "}
              <span className="brand-gradient-text">competitive coder</span>{" "}
              with a placement workflow that feels built for winners.
            </motion.h1>

            <motion.p
              {...heroAnimation(0.2)}
              className="max-w-2xl text-base text-zinc-300 sm:text-lg"
            >
              PlacementPrep gives you a complete journey: practice problems,
              custom test execution, contests, rank tracking, and placement
              resources — all designed to improve your coding speed + accuracy.
            </motion.p>

            <motion.div
              {...heroAnimation(0.3)}
              className="flex flex-wrap gap-3"
            >
              <Link
                href="/signup"
                className="rounded-full bg-gradient-to-r from-[#814ac8] to-[#df7afe] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#814ac8]/30"
              >
                Start for Free
              </Link>
              <Link
                href="/problems"
                className="rounded-full border border-[#333] px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-white/10"
              >
                Explore Problems
              </Link>
              <a
                href="#roadmap"
                className="rounded-full border border-[#333] px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-white/10"
              >
                View Roadmap
              </a>
            </motion.div>

            <motion.div
              {...heroAnimation(0.36)}
              className="flex flex-wrap items-center gap-2 text-xs text-zinc-300"
            >
              <span className="rounded-full border border-[#2a2a2a] bg-white/5 px-3 py-1">
                Daily drill friendly
              </span>
              <span className="rounded-full border border-[#2a2a2a] bg-white/5 px-3 py-1">
                OA-style execution loop
              </span>
              <span className="rounded-full border border-[#2a2a2a] bg-white/5 px-3 py-1">
                Contest confidence mode
              </span>
            </motion.div>
          </div>

          <motion.div
            initial={
              prefersReducedMotion ? false : { opacity: 0, x: 18, y: 18 }
            }
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.75, delay: 0.25 }
            }
            className="space-y-3"
          >
            <GlassCard className="hero-card-glow p-5">
              <p className="text-xs uppercase tracking-wide text-zinc-400">
                Live prep snapshot
              </p>
              <h2 className="mt-2 text-xl font-semibold text-white">
                Practice + Feedback + Strategy
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-zinc-300">
                <li>⚡ Fast custom runs with detailed output signals</li>
                <li>🎯 Company-focused curation for interview relevance</li>
                <li>🏆 Timed contest flow to sharpen speed under pressure</li>
                <li>🧭 Roadmaps + hub content for daily guided execution</li>
              </ul>
            </GlassCard>

            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
              {[
                { label: "Curated Questions", value: "250+" },
                { label: "Focus Modes", value: "Practice + Contest" },
                { label: "Target Outcome", value: "Placement Ready" },
              ].map((stat) => (
                <GlassCard key={stat.label} className="p-4">
                  <p className="text-xs text-zinc-500">{stat.label}</p>
                  <p className="mt-1 text-xl font-bold text-white">
                    {stat.value}
                  </p>
                </GlassCard>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <motion.section
        {...revealAnimation()}
        className="premium-panel space-y-4 rounded-3xl border border-[#222] bg-black/60 p-5 sm:p-6"
      >
        <div className="flex flex-wrap gap-2">
          {SOCIAL_PROOF_CHIPS.map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-[#2c2c2c] bg-white/5 px-3 py-1 text-xs font-medium text-zinc-300"
            >
              {chip}
            </span>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_METRICS.map((metric) => (
            <GlassCard key={metric.label} className="metric-card p-4">
              <p className="text-2xl font-bold text-white">{metric.value}</p>
              <p className="mt-1 text-xs text-zinc-400">{metric.label}</p>
            </GlassCard>
          ))}
        </div>
      </motion.section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURE_ITEMS.map((item, index) => (
          <motion.div key={item.title} {...revealAnimation(index * 0.08)}>
            <GlassCard className="h-full p-5">
              <h2 className="text-lg font-semibold text-white">{item.title}</h2>
              <p className="mt-2 text-sm text-zinc-400">{item.description}</p>
            </GlassCard>
          </motion.div>
        ))}
      </section>

      <div className="section-divider" aria-hidden />

      <section id="roadmap" className="space-y-4">
        <div>
          <h2 className="section-title">Guided Prep Roadmap</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Follow a practical progression from fundamentals to interview-ready
            speed.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {ROADMAP_PHASES.map((phase, index) => (
            <motion.div key={phase.title} {...revealAnimation(index * 0.08)}>
              <GlassCard className="h-full p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    {phase.title}
                  </p>
                  <span className="rounded-full border border-[#2c2c2c] bg-white/5 px-2.5 py-1 text-xs text-zinc-300">
                    {phase.duration}
                  </span>
                </div>
                <p className="mt-3 text-sm text-zinc-300">{phase.focus}</p>
                <p className="mt-3 rounded-xl border border-[#252525] bg-black/50 px-3 py-2 text-xs text-zinc-400">
                  Checkpoint: {phase.checkpoint}
                </p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="about" className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <GlassCard className="p-6">
          <h2 className="section-title">About PlacementPrep</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-300">
            This platform is built to bridge the gap between random DSA practice
            and actual placement success. Instead of solving blindly, you
            practice in a structured way: topic-wise, company-wise, and
            pressure-tested with contests.
          </p>

          <ul className="mt-4 space-y-2 text-sm text-zinc-300">
            {ABOUT_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <span className="mt-1 text-[#df7afe]">●</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="p-6">
          <h2 className="section-title">How it helps you daily</h2>
          <div className="mt-4 space-y-3">
            {FLOW_STEPS.map((step, index) => (
              <div
                key={step.title}
                className="rounded-xl border border-[#222] bg-black/50 p-3"
              >
                <p className="text-sm font-semibold text-white">
                  Step {index + 1}: {step.title}
                </p>
                <p className="mt-1 text-sm text-zinc-400">{step.detail}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="section-title">Community Momentum</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Learner feedback focused on prep clarity, speed, and confidence.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {TESTIMONIALS.map((testimonial, index) => (
            <motion.div
              key={`${testimonial.name}-${testimonial.role}`}
              {...revealAnimation(index * 0.06)}
            >
              <GlassCard className="h-full p-5">
                <p className="text-sm leading-6 text-zinc-300">
                  “{testimonial.quote}”
                </p>
                <div className="mt-4 border-t border-[#242424] pt-3">
                  <p className="text-sm font-semibold text-white">
                    {testimonial.name}
                  </p>
                  <p className="text-xs text-zinc-500">{testimonial.role}</p>
                  <span className="mt-2 inline-flex rounded-full border border-[#814ac8]/35 bg-[#814ac8]/10 px-2.5 py-1 text-[11px] text-[#df7afe]">
                    {testimonial.outcome}
                  </span>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="plans" className="space-y-4">
        <div>
          <h2 className="section-title">Choose Your Prep Intensity</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Start simple, then level up into a sharper placement sprint mode.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {PLAN_TEASERS.map((plan, index) => (
            <motion.div key={plan.name} {...revealAnimation(index * 0.07)}>
              <GlassCard
                className={`h-full p-5 ${
                  plan.highlighted
                    ? "border-[#814ac8]/55 bg-[#814ac8]/10 shadow-[0_0_0_1px_rgba(129,74,200,0.25)]"
                    : ""
                }`}
              >
                <p className="text-lg font-semibold text-white">{plan.name}</p>
                <p className="mt-1 text-sm text-zinc-400">{plan.idealFor}</p>
                <ul className="mt-4 space-y-2 text-sm text-zinc-300">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <span className="mt-1 text-[#df7afe]">●</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.href}
                  className={`mt-5 inline-flex rounded-full px-4 py-2 text-sm font-semibold ${
                    plan.highlighted
                      ? "bg-gradient-to-r from-[#814ac8] to-[#df7afe] text-white"
                      : "border border-[#2f2f2f] text-zinc-200 hover:bg-white/10"
                  }`}
                >
                  {plan.cta}
                </Link>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="faq" className="space-y-4">
        <div>
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Crisp answers for common prep doubts before you get started.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openFaqIndex === index;
            const panelId = `faq-panel-${index}`;

            return (
              <GlassCard key={item.question} className="p-1">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 rounded-xl px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#814ac8]"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() =>
                    setOpenFaqIndex((currentIndex) =>
                      currentIndex === index ? null : index,
                    )
                  }
                >
                  <span className="text-sm font-semibold text-white">
                    {item.question}
                  </span>
                  <span
                    className="text-lg font-semibold text-[#df7afe]"
                    aria-hidden
                  >
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen ? (
                  <div id={panelId} className="px-4 pb-4 text-sm text-zinc-300">
                    {item.answer}
                  </div>
                ) : null}
              </GlassCard>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="section-title">Explore Platform Sections</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Everything you need from coding practice to interview readiness.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              href: "/problems",
              label: "Problem List",
              hint: "Filter by difficulty, tags, and company frequency",
            },
            {
              href: "/contests",
              label: "Live Contests",
              hint: "Simulate OA pressure and improve timed performance",
            },
            {
              href: "/submissions",
              label: "Submission History",
              hint: "Audit verdict trends and reduce repeated mistakes",
            },
            {
              href: "/leaderboards/global",
              label: "Global Leaderboard",
              hint: "Benchmark your pace with other competitive learners",
            },
            {
              href: "/news",
              label: "Tech & Hiring News",
              hint: "Track placement trends and updates in real time",
            },
            {
              href: "/placement-hub",
              label: "Placement Hub",
              hint: "Guides, roadmaps, and resume interview resources",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="glass-card group p-5 transition hover:border-[#814ac8]/50 hover:bg-[#814ac8]/10"
            >
              <h3 className="text-lg font-semibold text-white transition group-hover:text-[#df7afe]">
                {item.label}
              </h3>
              <p className="mt-1 text-sm text-zinc-400">{item.hint}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
