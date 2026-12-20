import type { Metadata } from "next";
import { redirect } from "next/navigation";
import * as React from "react";

import { LoginForm } from "#/app/(auth)/login/form";
import { Icons } from "#/components/icons";
import { getCachedSession } from "#/lib/auth";

export const metadata: Metadata = {
  title: "Log in to SDH",
  description: "The Shamiri Digital Hub is a platform for managing the Shamiri Intervention.",
};

const highlights = [
  "Schedule sessions and mark attendance in a few taps",
  "Follow every student from screening to closed case",
  "Supervise fellows with reports that write themselves",
];

export default async function LoginPage() {
  if (await getCachedSession()) {
    redirect("/");
  }

  return (
    <div className="grid w-full lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section className="auth-backdrop relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex xl:p-16">
        <Icons.logo className="h-9 w-auto self-start text-white" aria-label="Shamiri Institute" />
        <div className="max-w-lg space-y-6">
          <h2 className="font-heading text-4xl leading-[1.15] font-semibold text-white xl:text-5xl xl:leading-[1.1]">
            Every session, every student, every story of care.
          </h2>
          <ul className="space-y-3 text-[0.9375rem] text-white/80">
            {highlights.map((highlight) => (
              <li key={highlight} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 rounded-full bg-shamiri-new-lighter-blue"
                />
                {highlight}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-white/60">
          The platform powering the Shamiri Intervention for youth mental health.
        </p>
      </section>

      <main className="flex min-h-dvh items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-5">
            <Icons.logoMark className="size-11" aria-hidden />
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold text-shamiri-black">Welcome to Shamiri Hub</h1>
              <p className="text-sm text-muted-foreground">
                The platform powering the Shamiri Intervention. Sign in to continue.
              </p>
            </div>
          </div>
          <React.Suspense
            fallback={<div className="h-11 w-full animate-pulse rounded-lg bg-muted" />}
          >
            <LoginForm />
          </React.Suspense>
          <p className="text-xs leading-5 text-muted-foreground">
            Use the Google account your Shamiri team registered for you. Trouble signing in? Ask
            your supervisor or hub coordinator to check the email on your profile.
          </p>
        </div>
      </main>
    </div>
  );
}
