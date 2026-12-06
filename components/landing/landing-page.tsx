"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Coins,
  FileSearch,
  FileText,
  Globe2,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { UserMenu, type SessionUser } from "@/components/auth/user-menu";
import { formatTokenCount } from "@/lib/auth-shared";
import type { PublicUsage } from "@/lib/usage";

const FEATURES = [
  {
    icon: FileSearch,
    title: "Ask across every document",
    body: "Upload PDF, DOCX, TXT or Markdown. DocuMind chunks, embeds and indexes each file so one question can search your whole library.",
  },
  {
    icon: Search,
    title: "Hybrid retrieval + rerank",
    body: "Vector similarity and Postgres full-text search are fused with Reciprocal Rank Fusion, then narrowed by Cohere Rerank.",
  },
  {
    icon: Sparkles,
    title: "Grounded, cited answers",
    body: "Answers are generated only from retrieved context and always carry inline citations you can inspect in the sources panel.",
  },
  {
    icon: ShieldCheck,
    title: "Hallucination checks",
    body: "A final grounding pass scores faithfulness and flags unsupported sentences before the answer is shown.",
  },
  {
    icon: Zap,
    title: "Agentic multi-hop",
    body: "When evidence is missing the agent rewrites the query, searches again and merges context — capped at two extra hops.",
  },
  {
    icon: Globe2,
    title: "Transparent usage",
    body: "A public usage page shows aggregate token consumption across all accounts. No queries, emails or documents are exposed.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Sign in with Google",
    body: "One click creates your private workspace. No passwords to remember and no shared login.",
  },
  {
    step: "02",
    title: "Upload your documents",
    body: "Drop in the files you want to reason over. They are parsed, chunked and embedded in the background.",
  },
  {
    step: "03",
    title: "Ask and verify",
    body: "Get a cited answer with a confidence score, inspect the exact source snippets, then ask a follow-up.",
  },
];

const STACK = [
  "Next.js 14",
  "shadcn/ui",
  "Framer Motion",
  "Supabase Auth",
  "pgvector",
  "Gemini",
  "Cohere Rerank",
  "Langfuse",
];

export interface LandingPageProps {
  signedIn: boolean;
  user: SessionUser | null;
  usage: PublicUsage;
  authError?: boolean;
  next?: string;
}

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
};

export function LandingPage({
  signedIn,
  user,
  usage,
  authError = false,
  next = "/app",
}: LandingPageProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <BackgroundDecor />

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
              D
            </span>
            <span className="text-base font-semibold tracking-tight">DocuMind</span>
          </Link>

          <nav className="ml-6 hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <Link href="#features" className="transition-colors hover:text-foreground">
              Features
            </Link>
            <Link href="#how-it-works" className="transition-colors hover:text-foreground">
              How it works
            </Link>
            <Link href="/usage" className="transition-colors hover:text-foreground">
              Global usage
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-foreground">
              Privacy
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {signedIn ? (
              <>
                <Link href="/app" className="hidden sm:block">
                  <Button size="sm" className="gap-1.5">
                    Open workspace <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <UserMenu user={user ?? {}} />
              </>
            ) : (
              <GoogleSignInButton
                next={next}
                size="sm"
                label="Sign in with Google"
                className="h-9"
              />
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {authError && (
          <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-6">
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              Google sign-in could not be completed. Please try again, or ask the
              admin to check the OAuth redirect URLs.
            </div>
          </div>
        )}

        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-24 lg:pt-20">
          <div>
            <motion.div {...fadeUp} transition={{ duration: 0.45 }}>
              <Badge variant="outline" className="gap-1.5 rounded-full border-primary/20 bg-primary/5 px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Open-source agentic RAG
              </Badge>
            </motion.div>

            <motion.h1
              {...fadeUp}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="mt-5 text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
            >
              Ask better questions of{" "}
              <span className="bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                every document
              </span>{" "}
              you own.
            </motion.h1>

            <motion.p
              {...fadeUp}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Upload your PDFs, reports and notes. DocuMind retrieves the right
              passages, reranks them, and answers with inline citations — plus a
              faithfulness score so you can trust what you read.
            </motion.p>

            <motion.div
              {...fadeUp}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              {signedIn ? (
                <Link href="/app">
                  <Button size="lg" className="group w-full gap-2 sm:w-auto">
                    Open your workspace
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              ) : (
                <GoogleSignInButton next={next} label="Start free with Google" />
              )}
              <Link href="/usage">
                <Button size="lg" variant="outline" className="w-full gap-2 sm:w-auto">
                  <Coins className="h-4 w-4" />
                  See global usage
                </Button>
              </Link>
            </motion.div>

            <motion.div
              {...fadeUp}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Google sign-in
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole className="h-3.5 w-3.5 text-emerald-500" />
                Private per-account workspace
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5 text-emerald-500" />
                Data stored in the US region
              </span>
            </motion.div>
          </div>

          <HeroPreview />
        </section>

        {/* Stats */}
        <section className="border-y border-border/60 bg-muted/20">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
            <Stat
              icon={<Coins className="h-4 w-4" />}
              label="Tokens consumed"
              value={formatTokenCount(usage.totalTokens)}
              sub="across all accounts"
            />
            <Stat
              icon={<Bot className="h-4 w-4" />}
              label="Queries answered"
              value={formatTokenCount(usage.totalQueries)}
              sub="grounded responses"
            />
            <Stat
              icon={<Users className="h-4 w-4" />}
              label="Members"
              value={formatTokenCount(usage.totalUsers)}
              sub="Google accounts"
            />
            <Stat
              icon={<Globe2 className="h-4 w-4" />}
              label="Data region"
              value="US"
              sub="Supabase hosted"
            />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
          <SectionHeading
            eyebrow="Why DocuMind"
            title="A research assistant that shows its work"
            description="Every layer is designed around one promise: if DocuMind says it, you can trace it back to a source."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.4, delay: index * 0.04 }}
                >
                  <Card className="h-full border-border/70 bg-card/60 transition-colors hover:border-primary/40">
                    <CardContent className="p-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-semibold tracking-tight">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {feature.body}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-y border-border/60 bg-muted/20">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <SectionHeading
              eyebrow="How it works"
              title="From upload to cited answer in three steps"
              description="No setup, no local models, no infrastructure. Sign in and drop a file."
            />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <motion.div
                  key={step.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.4, delay: index * 0.08 }}
                  className="relative rounded-xl border border-border/70 bg-background p-6"
                >
                  <span className="text-xs font-bold tracking-widest text-primary/60">
                    {step.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Quota */}
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <Badge variant="secondary" className="gap-1.5">
                <Coins className="h-3.5 w-3.5" /> Fair-use quota
              </Badge>
              <h2 className="mt-4 text-3xl font-bold tracking-tight">
                Everyone gets a limited token budget
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                To keep the free tier healthy, every Google account has a capped
                number of tokens. When the budget is exhausted, chat pauses and
                tells you exactly who to ask for a reset.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  Usage is counted per account, never shared with other users.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  Admins can reset a quota from the SQL editor or the admin API.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  Aggregate token totals are visible on the public usage page.
                </li>
              </ul>
            </div>

            <Card className="border-primary/20 bg-card/70 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                      <Coins className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Your token budget</p>
                      <p className="text-xs text-muted-foreground">
                        Example: 5,000 tokens
                      </p>
                    </div>
                  </div>
                  <Badge variant="warning">Limited</Badge>
                </div>
                <div className="mt-5 space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Used</span>
                    <span>4,820 / 5,000</span>
                  </div>
                  <Progress value={96} className="h-2" />
                </div>
                <div className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  <p className="font-medium text-amber-700 dark:text-amber-400">
                    Usage limit reached
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Please tell the admin to reset your quota or contact the
                    developer.
                  </p>
                </div>
                <Separator className="my-5" />
                <p className="text-xs text-muted-foreground">
                  Admins:{" "}
                  <code className="rounded bg-muted px-1 py-0.5">
                    POST /api/admin/reset
                  </code>{" "}
                  with{" "}
                  <code className="rounded bg-muted px-1 py-0.5">
                    {"{ email, tokenLimit }"}
                  </code>
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-primary/5 p-8 text-center sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
            <h2 className="relative text-2xl font-bold tracking-tight sm:text-3xl">
              Bring your documents. We&apos;ll bring the citations.
            </h2>
            <p className="relative mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
              Sign in with Google, upload a few files, and ask your first
              question in under a minute.
            </p>
            <div className="relative mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {signedIn ? (
                <Link href="/app">
                  <Button size="lg" className="gap-2">
                    Open workspace <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <GoogleSignInButton next={next} label="Continue with Google" />
              )}
              <Link href="/privacy">
                <Button size="lg" variant="outline">
                  Read the privacy policy
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="mr-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Built with open source
            </span>
            {STACK.map((item) => (
              <Badge key={item} variant="outline" className="font-normal text-muted-foreground">
                {item}
              </Badge>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
              D
            </span>
            DocuMind · Agentic RAG research assistant
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <Link href="/app" className="hover:text-foreground">
              Workspace
            </Link>
            <Link href="/usage" className="hover:text-foreground">
              Global usage
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <span className="inline-flex items-center gap-1 text-xs">
              <Globe2 className="h-3.5 w-3.5" /> US region
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function BackgroundDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:64px_64px] opacity-40 [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,#000_60%,transparent_100%)]" />
      <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
      <div className="absolute right-0 top-20 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-emerald-500/5 blur-3xl" />
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/70">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-xl font-semibold tabular-nums">{value}</p>
        <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
      </div>
    </div>
  );
}

function HeroPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.15 }}
      className="relative mx-auto w-full max-w-md lg:max-w-none"
    >
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-tr from-sky-500/10 via-violet-500/10 to-emerald-500/10 blur-2xl" />

      <Card className="overflow-hidden border-border/70 bg-card/80 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="ml-2 flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground">
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">annual-report-fy24.pdf</span>
          </div>
          <Badge variant="success" className="h-5 px-1.5 text-[10px]">
            Ready
          </Badge>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
            What were the main risks in FY24?
          </div>

          <div className="flex gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Bot className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border bg-background px-3.5 py-3 text-sm">
              <div className="mb-2 flex items-center gap-2">
                <Badge variant="success" className="h-5 gap-1 px-1.5 text-[10px]">
                  <CheckCircle2 className="h-3 w-3" /> 92% grounded
                </Badge>
              </div>
              <p className="leading-relaxed text-muted-foreground">
                The report highlights three material risks: supply-chain
                concentration, foreign-exchange exposure, and a pending
                regulatory review in the EU.
                <span className="ml-1 rounded bg-primary/10 px-1 text-[10px] font-semibold text-primary">
                  1
                </span>
                <span className="ml-0.5 rounded bg-primary/10 px-1 text-[10px] font-semibold text-primary">
                  2
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="rounded-md border bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground">
                  p.14 · Risk factors
                </span>
                <span className="rounded-md border bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground">
                  p.22 · FX exposure
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <motion.div
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.55, duration: 0.45 }}
        className="absolute -right-2 -top-4 hidden rounded-xl border bg-background/95 px-3 py-2 shadow-lg backdrop-blur sm:block"
      >
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Latency</p>
        <p className="text-sm font-semibold">1.8s · 5 stages</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.7, duration: 0.45 }}
        className="absolute -bottom-5 -left-3 hidden rounded-xl border bg-background/95 px-3 py-2 shadow-lg backdrop-blur sm:block"
      >
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Retrieved</p>
        <p className="text-sm font-semibold">20 → rerank 5</p>
      </motion.div>
    </motion.div>
  );
}
