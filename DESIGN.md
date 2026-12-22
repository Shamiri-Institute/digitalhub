# Design System — Shamiri Hub ("One Shamiri · Field Ledger")

## Direction & Mode

- **Surface mode:** Operate (daylight-legible operational workspace for Kenyan youth mental-health field staff across laptops and mobile phones).
- **Aesthetic thesis:** **Calm Maverick Authority (One Shamiri)** — warm stone shell framing crisp white work sheets, anchored by One Shamiri Midnight Navy (`#132964`), soft Iris active tints (`#EFEBFB`), and disciplined Maverick Lime (`#B8E91A` / `#EDF8BD`) punctuation marks on the brand emblem, hero moment, and live Today indicators. Clinical status hues remain strictly semantic.
- **Seed reference:** `seed:0123fa6e17d157cb`.

## Color Palette

| Role                | Token                                        | Hex                   | Contrast / Usage                                                                        |
| ------------------- | -------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------- |
| Shell ground        | `--color-shell`                              | `#f3f3ee`             | Warm stone outer frame, segmented tracks                                                |
| Secondary surface   | `--color-background-secondary`               | `#fafaf7`             | Table headers, school header ribbon, subtle bands                                       |
| Active work sheet   | `--color-background`                         | `#ffffff`             | Main content canvas, cards, popovers, dialogs                                           |
| Hairline border     | `--color-shamiri-light-grey`                 | `#e4e3dc`             | Warm mineral rules and card/table dividers                                              |
| Primary ink         | `--color-shamiri-black`                      | `#0f172a`             | Headings, table primaries, KPI counts                                                   |
| Secondary ink       | `--color-shamiri-text-dark-grey`             | `#363e52`             | Body text, table cells, secondary controls                                              |
| Muted ink           | `--color-shamiri-text-grey`                  | `#555c70`             | Metadata, table headers, timestamps (6.7:1 on white)                                    |
| Placeholder ink     | `--color-shamiri-placeholder`                | `#62697d`             | Form placeholders (5.3:1 on white, WCAG AA)                                             |
| Primary Navy        | `--color-shamiri-new-blue`                   | `#132964`             | Primary buttons, active nav icons, links, focus rings, Login hero (12.8:1 AAA on white) |
| Navy hover / active | `--color-shamiri-new-blue-hover` / `-active` | `#0e2050` / `#0a173b` | Interactive navy button states                                                          |
| Iris selection tint | `--color-shamiri-new-light-blue`             | `#efebfb`             | Active phone tab pill, school monogram, selection tint (11.6:1 AAA with `#132964` ink)  |
| Maverick Lime       | `--color-shamiri-lime`                       | `#b8e91a`             | Brand ribbon `S` bridge, Login hero highlight & bullets on `#132964` (10.2:1 AAA)       |
| Lime soft / subtle  | `--color-shamiri-lime-soft` / `-subtle`      | `#edf8bd` / `#f6fbde` | `"Today"` session badges & day-group header (`#132964` ink, 11.9:1–12.3:1 AAA)          |
| Success / Health    | `--color-shamiri-green` on `#e3f2e1`         | `#1e6f31`             | Occurred sessions, active status, submitted reports (6.1:1 AA)                          |
| Caution / Care      | `--color-shamiri-dark-orange`                | `#8a4800`             | Risk-positive counts, rescheduled emphasis (6.4:1 AA; `#f98600` for icons/charts)       |
| Urgent / Academy    | `--color-shamiri-light-red` on `#fff0ed`     | `#c81e1e`             | Overdue/action-required triage, errors, dropout (5.8:1 AA)                              |

## Brand Mark & Typography

- **Logo mark (`Icons.logo`, `Icons.logoMark`):** Official One Shamiri lowercase geometric wordmark and 3-path folded-ribbon `S` emblem (`currentColor` arms + `--color-shamiri-lime` center bridge), replacing the legacy lightbulb-Africa mark at ~4× smaller SVG payload.
- **Headings & KPIs:** `Urbanist` SemiBold (`--font-heading`, `600`), tight heading tracking (`-0.025em`), `text-wrap: balance`, `text-rendering: optimizeLegibility` scoped strictly to `h1, h2, h3`. Carries the geometric modernist energy of ITC Avant Garde via zero-license `next/font/google` WOFF2 subsetting.
- **Body, labels & dense data:** `Inter` 400/500/600 (`--font-sans`) with `cv11` and `ss01` stylistic sets; `tabular-nums` on all tables, counts, times, and phone numbers. Kept over Urbanist/ITC Avant Garde for body & table cells because dense 12–14px clinical tables require open apertures and unambiguous `1`/`I`/`l` disambiguation on student IDs and phone numbers.
- **Mobile input anti-zoom:** Coarse-pointer inputs enforce `font-size: max(1rem, 1em)`.

## Layout & Navigation Architecture

- **Desktop shell:** Collapsible grouped left sidebar (`15.5rem` expanded; auto-rail `< 68rem` / `1088px`, toggleable via `[` or button) framing a full-height white `<main>` sheet (`flex-col` so `PageFooter` anchors cleanly to the bottom of short routes).
- **Navigation chunking:** Role navigation links are organized into labeled groups of `≤4` items (`Field`, `People`, `Care`, `Operations`, `Management`) with distinct icons per route.
- **Mobile shell (`< 768px`) & Safe Areas:** `viewport-fit=cover` + `interactive-widget=resizes-content` + `theme-color: #ffffff`; compact safe-area-aware top bar (`Search`, `Notifications`, `Account` — all `relative touch-target` ≥44px), `1rem` mobile container gutters (`1.5rem` at `md+`), and role-prioritized bottom tab bar (`4` top tabs with `prefetch={false}` to protect 3G/4G bandwidth + `More` sheet).
- **School Workspace (`SchoolViewLayout`):** Horizontal **School Identity & Progress Ribbon** (breadcrumb + school switcher + prev/next from `md+` + monogram + full-width mobile KPIs + compact single-line session progress bar with viewport-clamped milestone popover + semantic `<nav>` `<Link>` tabs) with a **School details** dialog for contacts, directions, and dropout history — giving tables 100% of viewport width with zero double-sidebar clipping.
- **Daily Field Briefings & Responsive Calendars:** `FellowToday` (`/fel/schedule`) and `SupervisorToday` (`/sc/schedule`, `/hc/schedule`) lead above the calendar, reusing the loaded schedule query (zero duplicate DB round-trips, matched skeleton on cold `no-tz` loads). Real phones default to **List** (`list-view.tsx`); `< 1024px` **Month** renders a zero-scroll 7-column dot-grid + inline **Selected-Day Agenda Card** (`DayAgendaPanel`), `< 1024px` **Week** renders a 7-day strip picker + agenda, **Day** uses a single aligned CSS Grid timeline, and HC **Table** uses a zero-clipping 7-day strip.
- **Charts & Dashboards:** 2-column tablet grids (`sm:grid-cols-2 xl:grid-cols-4`) prevent portrait-iPad crushing, and HC chart rows above DataTables switch to native CSS `scroll-snap-type: x mandatory` strips on `< 640px` so primary tables remain immediately reachable.
- **Support & Feedback:** `"Get help"` opens `HelpDialog` with copyable `tech-support@shamiri.institute`, mail link, on-demand Sentry `"Report a bug"` trigger (floating corner widget disabled via `autoInject: false`), and keyboard shortcuts; `PageFooter` surfaces `"Report a bug"`, `Support`, and `Cookie settings` cleanly at the bottom of every page with `touch-target` hit areas; `CookieConsent` uses equal-weight outline buttons clear of login CTAs and mobile tab bars.

## Interactive Patterns & Accessibility

- **`⌘K` / `Ctrl K` Command Menu + Quick Record Drawer:** Searches all 7 roles with prefix-first ranking and explicit `"idle" | "loading" | "error"` recovery (inline Retry). Selecting a School/Hub navigates directly; selecting a Fellow, Supervisor, or Student opens `QuickRecordDrawer` with tap-to-call, copy actions, and a one-click jump into the filtered list.
- **Hardened `DataTable`:** Stationary `rounded-xl` outer frame (`overflow-hidden`) wrapping an `overscroll-x-contain` inner scroll container with sticky right-pinned `⋯` actions column (hairline + soft depth shadow), full-width dead-center empty states below `<Table>`, pure-CSS progressive column priorities (`secondary` / `tablet` / `optional`, 100% visible at `≥1024px`), compact single-row mobile search + icon-only column toggle, simplified mobile pagination, reactive `?q=` URL synchronization, inline `×` clear button + Escape clear, and Enter/blur page-number commit.
- **Touch & keyboard:** All interactive controls include visible `#132964` focus rings, `touch-action: manipulation`, control-scoped `user-select: none` / `-webkit-touch-callout: none`, `overscroll-behavior: contain` on dialogs/menus/popovers/sidebars, viewport-clamped popovers & menus, `≥44px` coarse-pointer hit targets (`touch-target`, `pointer-coarse:[--cell-size:2.5rem]` on datepickers), and `prefers-reduced-motion` compliance.
