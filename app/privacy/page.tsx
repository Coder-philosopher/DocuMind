import Link from "next/link";
import { ArrowLeft, Globe2, LockKeyhole, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "Privacy — DocuMind",
  description:
    "How DocuMind stores and uses your Google account, documents and token usage. Data is stored in the United States region.",
};

const SECTIONS = [
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: "What we collect",
    body: [
      "Your Google account basics: name, email address and profile picture, provided by Google when you sign in.",
      "The documents you upload, the text extracted from them, and the questions and answers in your conversations.",
      "Token usage per query (input/output counts) so we can enforce the per-account quota and show aggregate usage.",
    ],
  },
  {
    icon: <LockKeyhole className="h-5 w-5" />,
    title: "How we use it",
    body: [
      "To give you a private workspace: your documents and conversations are scoped to your account and are not shown to other users.",
      "To answer your questions using retrieval-augmented generation with inline citations.",
      "To operate a fair-use token quota and to publish only aggregate, non-identifying token totals on the public usage page.",
    ],
  },
  {
    icon: <Globe2 className="h-5 w-5" />,
    title: "Where data is stored",
    body: [
      "Application data is stored in our Supabase project, hosted in the United States region.",
      "Requests to third-party AI providers (Google Gemini for embeddings/generation and Cohere for reranking) are made to provide the answer and are subject to those providers' terms.",
      "We do not sell your data, and we do not use your documents to train public models.",
    ],
  },
  {
    icon: <Trash2 className="h-5 w-5" />,
    title: "Retention and deletion",
    body: [
      "You can delete individual documents from the workspace sidebar at any time. Deleting a document also deletes its extracted chunks.",
      "To delete your account and all associated data, contact the developer or admin. We will remove your profile, documents, conversations and query logs.",
      "Aggregate token counts may remain in non-identifying form after deletion.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center gap-3 px-4 sm:px-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="-ml-2 gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Home
            </Button>
          </Link>
          <Link href="/" className="ml-2 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              D
            </span>
            <span className="font-semibold tracking-tight">DocuMind</span>
          </Link>
          <div className="ml-auto">
            <Badge variant="secondary" className="gap-1">
              <Globe2 className="h-3.5 w-3.5" /> US region
            </Badge>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary/70">
            Privacy
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Privacy policy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            DocuMind is a document research assistant. This page explains what we
            store, why, and where. In short: we save your data to run your
            workspace and to display non-identifying aggregate token usage, and
            that data is stored in the United States region.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Last updated: December 2026
          </p>
        </div>

        <div className="mt-10 space-y-4">
          {SECTIONS.map((section) => (
            <Card key={section.title} className="border-border/70 bg-card/60">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {section.icon}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight">
                      {section.title}
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
                      {section.body.map((line) => (
                        <li key={line} className="flex gap-2">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/60" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-6 border-primary/20 bg-primary/5">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold tracking-tight">Public usage data</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The public usage page shows only totals: tokens consumed, queries
                answered and number of accounts. It never shows emails, queries
                or document names.
              </p>
            </div>
            <Link href="/usage">
              <Button variant="outline">View public usage</Button>
            </Link>
          </CardContent>
        </Card>

        <div className="mt-8 rounded-xl border border-border/70 p-6 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Contact</p>
          <p className="mt-1">
            Questions about this policy, account deletion or a quota reset? Contact
            the developer or the workspace admin.
          </p>
        </div>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <span>DocuMind · Data stored in the US region</span>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <Link href="/usage" className="hover:text-foreground">
              Public usage
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
