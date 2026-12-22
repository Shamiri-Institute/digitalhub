# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Shamiri Hub is an operational platform for staff delivering the Shamiri Intervention (evidence-based youth mental health programs in secondary schools, primarily in Kenya):

- **Supervisors (`sc`)**: Manage assigned schools, oversee and evaluate Fellows, track weekly sessions, review student triage queues, manage active clinical cases, file session recordings, and submit operational reports. Work across desktop laptops and Android phones in the field.
- **Fellows (`fel`)**: Near-peer youth lay providers running weekly intervention sessions (`Pre`, `S1`–`S8`, `DFU1`–`DFU6`) with student groups at partner schools. Primarily on phones in transit and classrooms; need immediate visibility into today's sessions, school details, attendance, group rosters, and support tickets.
- **Hub Coordinators (`hc`)**: Oversee a regional hub's schools, supervisors, fellows, students, surveys, payouts/expenses, and monitoring reports.
- **Clinical Leads (`cl`) & Clinical Team (`ct`)**: Manage escalated clinical cases, triage audits/fidelity/handoffs, referrals, and referral facilities.
- **Teachers (`teacher`)**: Submit and track student referrals at their school, follow emergency protocols, and view school referral summaries.
- **Admins (`admin`)**: Manage projects, hubs, users, surveys, payouts, and system-wide reporting.

## Product Purpose

Coordinate end-to-end delivery of school-based youth mental health interventions—from scheduling sessions and marking attendance to supervising lay providers, escalating clinical risk, running paper/digital surveys, and tracking payouts—so every student receives timely, safe, high-fidelity care.

## Positioning

Purpose-built for stepped-care, lay-provider mental health operations in East African schools: connects classroom-level weekly session logistics (Fellows & Supervisors) directly to clinical safety queues (Triage, Clinical Cases, Teacher Referrals) inside one fast, mobile-resilient workspace.

## Operating Context

- Used on both desktop laptops (school review, reporting, triage, table management) and mid-range Android phones on variable 3G/4G connections in the field (morning schedule check, attendance, emergency escalation, calling a fellow or school contact).
- High-stakes workflows include clinical risk screening, student safety triage, case notes, attendance tied to fellow stipends/payouts, and confidential student records.
- Supports multi-role memberships and project switching per implementer.

## Capabilities and Constraints

- Stack: Next.js 16 (App Router, React Server Components & Server Actions), React 19, TypeScript, Tailwind CSS v4, Base UI (`@base-ui/react`), TanStack Table, Drizzle ORM on PostgreSQL.
- Performance constraint: Must remain as fast as or faster than `dev` (zero gratuitous client bundle bloat, lean RSC queries, smooth interactions on mobile).
- Verification gate: `pnpm run typecheck`, `pnpm run stylecheck`, and relevant Playwright/Vitest tests must pass.
- Confirmed scope priority (user-directed): Start with the **Supervisor (`sc`)** and **Fellow (`fel`)** modules plus shared shell/table/search foundations; legacy Figma designs represent the prior `dev` baseline and are not visually binding.

## Brand Commitments

- Name: **Shamiri Hub** (by Shamiri Institute Inc.).
- Existing SVG brand emblem/mark (`ShamiriLogo` / lightbulb-with-Africa mark) and support contact (`tech-support@shamiri.institute`).
- Tone: Clear, human, trustworthy, calm under clinical urgency—never playful gamification or vague corporate filler.

## Evidence on Hand

- Live Next.js codebase with 148 routes across 7 roles (`app/(platform)` and `app/(auth)`), seeded PostgreSQL database, and automated E2E coverage (`tests/e2e/platform-pages.spec.ts`).
- Historical Figma reference (`Shamiri-Hub-Redesign`, Supervisor School Fellows view) documenting the prior `dev` baseline.

## Product Principles

1. **Field-first clarity**: The next task (today's session, open triage alert, school roster) is immediately actionable within seconds on both phone and laptop.
2. **Truthful states**: Loading, offline, no-search-match, empty data, and save-in-progress states are unambiguous and never trap or mislead the user.
3. **Zero wasted pixels on operational screens**: Dense tables, clinical records, and schedules get maximum breathing room without competing chrome.
4. **Speed as respect**: Fast loads, instant keyboard/touch navigation, and lean queries respect staff time and Kenyan mobile bandwidth.
5. **Safe guardrails for high-stakes care**: Clinical notes, assignments, and attendance protect against accidental loss or silent failure.

## Accessibility & Inclusion

- WCAG AA contrast (≥4.5:1 body/placeholder text, ≥3:1 UI borders and large text) for bright outdoor schoolyards and low-vision users.
- ≥44×44px touch targets on coarse pointers, full keyboard navigation, semantic landmarks/links, and `prefers-reduced-motion` support.
