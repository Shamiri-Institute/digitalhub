# Design System — Shamiri Hub ("Field Ledger")

## Direction & Mode

- **Surface mode:** Operate (daylight-legible operational workspace for Kenyan youth mental-health field staff across laptops and mobile phones).
- **Aesthetic thesis:** **Field Ledger** — warm limestone shell framing crisp white work sheets, deep savanna ink, Shamiri cobalt reserved for active navigation and primary actions, and clinical signal hues used strictly where status carries meaning.
- **Seed reference:** `seed:0123fa6e17d157cb`.

## Color Palette

| Role                 | Token                                        | Hex                   | Contrast / Usage                                       |
| -------------------- | -------------------------------------------- | --------------------- | ------------------------------------------------------ |
| Shell ground         | `--color-shell`                              | `#f4f2ec`             | Warm limestone outer frame, segmented tracks           |
| Secondary surface    | `--color-background-secondary`               | `#faf9f6`             | Table headers, school header ribbon, subtle bands      |
| Active work sheet    | `--color-background`                         | `#ffffff`             | Main content canvas, cards, popovers, dialogs          |
| Hairline border      | `--color-shamiri-light-grey`                 | `#e5e2da`             | Warm mineral rules and card/table dividers             |
| Primary ink          | `--color-shamiri-black`                      | `#141923`             | Headings, table primaries, KPI counts                  |
| Secondary ink        | `--color-shamiri-text-dark-grey`             | `#3d4350`             | Body text, table cells, secondary controls             |
| Muted ink            | `--color-shamiri-text-grey`                  | `#575d6a`             | Metadata, table headers, timestamps (≥5.5:1 on white)  |
| Placeholder ink      | `--color-shamiri-placeholder`                | `#646a76`             | Form placeholders (5.0:1 on white, WCAG AA)            |
| Brand cobalt         | `--color-shamiri-new-blue`                   | `#005ec4`             | Primary buttons, active nav icons, links, focus rings  |
| Brand hover / active | `--color-shamiri-new-blue-hover` / `-active` | `#004fa6` / `#00428c` | Interactive cobalt states                              |
| Brand tint           | `--color-shamiri-new-light-blue`             | `#eaf3ff`             | Active phone tab pill, school monogram, selection tint |
| Success / Completed  | `--color-shamiri-green` on `#eaf7ef`         | `#0d7a3b`             | Occurred sessions, active status                       |
| Caution / Risk       | `--color-shamiri-dark-orange`                | `#9a5500`             | Risk-positive counts, rescheduled emphasis             |
| Urgent / Clinical    | `--color-shamiri-light-red` on `#fef1f2`     | `#c21f2b`             | Overdue/action-required triage, errors, dropout        |

## Typography

- **Headings & KPIs:** `Figtree` SemiBold (`--font-heading`), tight heading tracking (`-0.02em`), `text-wrap: balance`, `text-rendering: optimizeLegibility` scoped strictly to `h1, h2, h3`.
- **Body, labels & dense data:** `Inter` 400/500/600 (`--font-sans`) with `cv11` and `ss01` stylistic sets; `tabular-nums` on all tables, counts, times, and phone numbers.
- **Mobile input anti-zoom:** Coarse-pointer inputs enforce `font-size: max(1rem, 1em)`.

## Layout & Navigation Architecture

- **Desktop shell:** Collapsible grouped left sidebar (`15.5rem` expanded; auto-rail `< 68rem` / `1088px`, toggleable via `[` or button) framing a full-height white `<main>` sheet (`flex-col` so `PageFooter` anchors cleanly to the bottom of short routes).
- **Navigation chunking:** Role navigation links are organized into labeled groups of `≤4` items (`Field`, `People`, `Care`, `Operations`, `Management`) with distinct icons per route.
- **Mobile shell (`< 768px`):** Compact top bar (`Search`, `Notifications`, `Account` — all `relative touch-target` ≥44px) + role-prioritized bottom tab bar (`4` top tabs + `More` sheet).
- **School Workspace (`SchoolViewLayout`):** Horizontal **School Identity & Progress Ribbon** (breadcrumb + school switcher + prev/next + monogram + inline KPIs + compact single-line session progress bar with on-demand milestone popover + semantic `<nav>` `<Link>` tabs) with a **School details** dialog for contacts, directions, and dropout history — giving tables 100% of viewport width with zero double-sidebar clipping.
- **Daily Field Briefings & Mobile Schedules:** `FellowToday` (`/fel/schedule`) and `SupervisorToday` (`/sc/schedule`) lead above the calendar, reusing the loaded schedule query (zero duplicate DB round-trips). Mobile viewports default schedules to a zero-horizontal-scroll stacked card **List** view (`list-view.tsx`) with inline 44px action buttons.
- **Support & Feedback:** `"Get help"` opens `HelpDialog` with copyable `tech-support@shamiri.institute`, mail link, on-demand Sentry `"Report a bug"` trigger (floating corner widget disabled via `autoInject: false`), and keyboard shortcuts; `PageFooter` surfaces `"Report a bug"`, `Support`, and `Cookie settings` cleanly at the bottom of every page; `CookieConsent` uses equal-weight outline buttons clear of login CTAs and mobile tab bars.

## Interactive Patterns & Accessibility

- **`⌘K` / `Ctrl K` Command Menu + Quick Record Drawer:** Searches all 7 roles with prefix-first ranking and explicit `"idle" | "loading" | "error"` recovery (inline Retry). Selecting a School/Hub navigates directly; selecting a Fellow, Supervisor, or Student opens `QuickRecordDrawer` with tap-to-call, copy actions, and a one-click jump into the filtered list.
- **Hardened `DataTable`:** Reactive `?q=` URL synchronization, inline `×` clear button + Escape clear, full-width mobile search, Enter/blur page-number commit, `requestAnimationFrame`-throttled horizontal scroll edge fades, and row-state-preserving pinned mobile actions.
- **Touch & keyboard:** All interactive controls include visible cobalt focus rings, `touch-action: manipulation`, `≥44px` coarse-pointer hit targets (`touch-target` on mobile header, pagination, calendar/school steppers), and `prefers-reduced-motion` compliance.
- **Support & Feedback:** `"Get help"` opens `HelpDialog` with copyable `tech-support@shamiri.institute`, mail link, and keyboard shortcuts; `CookieConsent` docks compactly clear of login CTAs and mobile tab bars; `#sentry-feedback` clears the mobile tab bar and desktop footer links.
