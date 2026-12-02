// Fix commits with no input domain a property can quantify over.
// coverage.test.ts fails when a new fix commit is missing from here and from a property.
export const exclusions: Record<string, string> = {
  "0f94c89ce624a26e988a31d747044eafed117247":
    "Interface wiring with no pure function of inputs. fix(ui): keep menus, selects and popovers still while they open.",
  "1d0635064f4f163642e02539935402f6d08b2472":
    "Interface wiring with no pure function of inputs. fix(schedule): keep calendar navigation buttons in place across periods.",
  a81b859a20c06ebc5ae1d7ac1e642caaeb52c14b:
    "Interface wiring with no pure function of inputs. fix(ui): fix the pre-existing issues the Base UI audit found.",
  f672da4dc7c0fd650a5834534c07dd469a70a8ca:
    "Tooling or lint change with no product input. fix(hooks): let pre-push pass when only lockfiles change.",
  "400741484376edfd1d09d11eba3c4424239e37a4":
    "Tooling or lint change with no product input. fix(tests): select form comboboxes by their field label.",
  e794440d5a80afb72a02fab5210e69e1668f89c6:
    "Presentation change with no input domain. fix(ui): match the Figma type system and elevation.",
  a9ef9bac670fe1da43e2b85deecf1f221ea6b546:
    "Interface wiring with no pure function of inputs. fix: keep the attendance and group report dialogs open while they save.",
  "18b57e444cef7cb5c4178c1bdb89b1577915153e":
    "The fix is bound to a database write or component state in components/common/profile/profile-dialog.tsx, lib/actions/profile/index.ts. No pure function of inputs remains. fix(profile): keep fellow profiles view-only and the name read-only.",
  "58ee005cbfd85239b49a0988bf9128e998dc96af":
    "The fix is bound to a database write or component state in app/(platform)/sc/actions.ts, app/(platform)/sc/reporting/expenses/fellows/actions.ts. No pure function of inputs remains. fix(sc): scope a supervisor's fellows to the supervisor's hub.",
  e2ee7805579a1fe9cdc12fafdbe9029c63b69a1e:
    "The fix is bound to a database write or component state in lib/actions/session/session.ts. No pure function of inputs remains. fix(session): check the caller's hub when saving session ratings.",
  "25932f7422f0b7f505606f7ee2653ed91670440e":
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/components/case-unterminate-dialog.tsx, app/(platform)/sc/clinical/components/case-notes-form.tsx. No pure function of inputs remains. fix: keep the clinical case and triage dialogs open until saved.",
  "6f3061f14ad422f99ed3f11ed8911dfeb0184e45":
    "The fix is bound to a database write or component state in app/(platform)/admin/surveys/[surveyId]/versions/[versionNumber]/components/publish-dialog.tsx, app/(platform)/hc/supervisors/components/dropout-supervisor-form.tsx. No pure function of inputs remains. fix: keep a dialog open while its save runs, in DialogContent; guard the session and ticket dialogs.",
  d2ac5d7b20a48a1391b3c969bfbec831e6af95b2:
    "The fix is bound to a database write or component state in .github/workflows/e2e.yml, README.md. No pure function of inputs remains. fix: keep attendance photos added mid-upload, reopen the group report at its start, keep unarchive open mid-save, label untranscribed recordings.",
  abbb84ff77e1f4c09506dda63a7dced4d83c3ffe:
    "One-off data backfill. fix: schools table names the latest held session; backfill session_type on intervention sessions.",
  "9ebc3fcc3e7e599cb9a809140bc29ae8f9d9e2e3":
    "The fix is bound to a database write or component state in app/(platform)/admin/surveys/[surveyId]/versions/[versionNumber]/components/publish-dialog.tsx, app/(platform)/hc/supervisors/components/dropout-supervisor-form.tsx. No pure function of inputs remains. fix: dialogs stay open mid-write, no referral of terminated cases, triage referrals stay in the session hub.",
  "8db8d938d3331d9e5f88cea7dc1579fbaa0bb1ef":
    "The fix is bound to a database write or component state in app/(platform)/cl/triage/audits/action.ts, app/(platform)/cl/triage/audits/audit-data-table.tsx. No pure function of inputs remains. fix: blank bulk attendance, required case referrer, re-routed triage reviews.",
  "7789430be560ab0a53cc8640fc80c0e9da37d1a0":
    "The fix is bound to a database write or component state in app/(platform)/admin/hubs/components/hub-dialog.tsx, app/(platform)/admin/hubs/components/hub-manager-dialogs.tsx. No pure function of inputs remains. fix(forms): show every Zod error inline and announce required fields.",
  "58488e51f0c8af25736c5e6d4418f4bb68a5614e":
    "Presentation change with no input domain. fix(a11y): name the remaining unnamed buttons and strengthen weak focus rings.",
  b418590a312c9d17d0cf6808307d08febd2c4f66:
    "Presentation change with no input domain. fix(ui): give every platform page one h1.",
  "275b4a4c5e150aea6a7ca921745646143ef9efc6":
    "Presentation change with no input domain. fix(ui): keep the app shell on errors and 404s, reduce overlay motion, return dialog focus.",
  b157da80989405f2f1a9c86c9bdb482160a3178b:
    "The fix is bound to a database write or component state in app/(platform)/fel/schools/[visibleId]/students/page.tsx, app/(platform)/hc/schools/[visibleId]/fellows/actions.ts. No pure function of inputs remains. fix: serialize fellow dropout with group writes, guard supervisor assignments, record student group transfers.",
  eb5485df84e3002d1401a93cfa353616eaf5aa9c:
    "Presentation change with no input domain. fix(ui): open row action menus and their dialogs from the keyboard.",
  "2fd48993448010f5cf3dc94c660c3e5ca6b898e0":
    "The fix is bound to a database write or component state in app/(platform)/admin/hubs/components/columns.tsx, app/(platform)/admin/surveys/[surveyId]/components/versions-datatable.tsx. No pure function of inputs remains. fix(ui): size data-table columns to content and fix the pager.",
  "26cad9a77dcbfd60de8152626cac266d98ca0159":
    "Presentation change with no input domain. fix(ui): reach sign-out on phones and by keyboard in the app shell.",
  "6d2cea7d6d4ed1542a07b74733a22f799dc15783":
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/actions.ts, app/(platform)/ops/reporting/expenses/payout-history/actions.ts. No pure function of inputs remains. fix: lock report-page evaluation edits, stop double payout stamps, keep school dropouts on edit.",
  "3fb600639ef57b311c7831582424ba379a13b056":
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/actions.ts, app/(platform)/sc/clinical/action.ts. No pure function of inputs remains. fix: keep dropped-out fellows off groups and close clinical case and ticket races.",
  "445e2a351fea179f9402b8b2ae15f0ba96cf2982":
    "The fix is bound to a database write or component state in app/(platform)/hc/schemas.ts, components/common/student/triage-event-modal.tsx. No pure function of inputs remains. fix: guard session, triage and ticket state changes on the server.",
  f92c0c1b356bcdbc431397a130d5af69624401f1:
    "The fix is bound to a database write or component state in app/(platform)/admin/hubs/components/hub-stats.tsx, app/(platform)/admin/hubs/queries.ts. No pure function of inputs remains. fix(admin): count hub fellow attendance per group, not per complete session (ENG-2622).",
  ed36600159316ab3de564643d472a60a1726ebfb:
    "The fix is bound to a database write or component state in components/common/fellow-reports/group-report/actions.ts. No pure function of inputs remains. fix(reports): show each fellow group report under its author.",
  "20798bef7d95077ad2044a8c6a50fb8560f35bd7":
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/actions.ts, app/(platform)/cl/clinical/components/case-unterminate-dialog.tsx. No pure function of inputs remains. fix(clinical): enforce the clinical case hierarchy (ENG-2399).",
  f61de2e00aa4b7d49e5795bbbb5b589b32ea6c9c:
    "The fix is bound to a database write or component state in app/(auth)/login/form.tsx, app/(platform)/cl/clinical/actions.ts. No pure function of inputs remains. fix(clinical): add an accept step for clinical-lead referrals, and fix form state.",
  "8ba1ed54ac2ccc8a537aac8993cce9b2547c225f":
    "The fix is bound to a database write or component state in app/(platform)/sc/clinical/components/case-notes-form.tsx, components/common/student/student-attendance-menu.tsx. No pure function of inputs remains. fix(attendance): show failed loads as failures in student attendance and case notes.",
  "39121fdbb217b993a9cdfc686e7cbbdea0998968":
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/actions.ts, app/(platform)/cl/clinical/components/clinical-lead-cases.tsx. No pure function of inputs remains. fix(clinical): keep each expanded case row and board with its own case.",
  "87396150a4ec3b2c39511879f7d87d6a9a2eb469":
    "The fix is bound to a database write or component state in components/common/student/columns.tsx, components/common/student/students-datatable-menu.tsx. No pure function of inputs remains. fix(students): pre-fill mark attendance from the student's current row.",
  af255022ee27b5afc45a13422706d83a0f44c7a4:
    "The fix is bound to a database write or component state in components/common/fellow/fellow-attendance.tsx, components/common/student/student-attendance.tsx. No pure function of inputs remains. fix(data-table): keep the selection and page when the table's data changes.",
  d599ec2a5e9568e35e1a764ac96f078fb72f50ad:
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/page.tsx, app/(platform)/hc/students/components/search-command.tsx. No pure function of inputs remains. fix(schools): show the selected school from the URL on the hub coordinator page.",
  deff455b54f20cfe449a531d43278fd7c78812e2:
    "Interface wiring with no pure function of inputs. fix: dialog state bugs from stale selections, copied props and missed resets.",
  f5825916a1a24674cd181a281b20e0dcff5d576d:
    "One-off data backfill. fix(db): backfill actual dates for the 2023-24 projects (ENG-2558).",
  "3e91bdc5756389a9d64a036deebab7494bfcfc81":
    "Interface wiring with no pure function of inputs. fix: remove actions from the Supervisor schools table that did nothing..",
  e776835882f2362c20997784ecab072bd502b613:
    "The fix is bound to a database write or component state in app/(platform)/admin/students/page.tsx, db/schema.ts. No pure function of inputs remains. fix(db): enforce intervention_sessions.hub_id with composite FKs to school and session type.",
  f343dafd764537e7eece78ad030d2b08cc24fbf1:
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/components/case-unterminate-dialog.tsx, app/(platform)/hc/schools/components/weekly-hub-report-button-and-form.tsx. No pure function of inputs remains. fix(ui): name untitled dialogs, label the session note, drop ts-expect-error and make two columns searchable.",
  "89e10ff1e9d53f794bf782b0f327eeea2c6c341f":
    "The fix is bound to a database write or component state in db/seed/seed.ts, drizzle/0014_repair_membership_identifiers.sql. No pure function of inputs remains. fix(db)!: repair implementer_members.identifier after the typeid id rewrite.",
  "11e3da0537cb2f5a084ee6cfbbc45058303534bd":
    "The fix is bound to a database write or component state in app/(platform)/hc/schemas.ts, app/(platform)/hc/supervisors/actions.ts. No pure function of inputs remains. fix(auth): scope student attendance, student details and supervisor attendance writes to the caller's hub.",
  a5b5943d02039a1198e799144929e5558e64270e:
    "Interface wiring with no pure function of inputs. fix(assign fellow supervisor): run the write in the select handler, not an effect.",
  f4ca9dffc4336a6dd24d58742853da49ea472536:
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/actions.ts, app/(platform)/sc/clinical/action.ts. No pure function of inputs remains. fix(auth): parse ticket input, check ticket party on status reads, narrow clinical form data.",
  "7b9fc21df664aaae4a960ea6bee9ce5e3f5313cd":
    "The fix is bound to a database write or component state in app/(platform)/admin/fellows/page.tsx, app/(platform)/admin/students/page.tsx. No pure function of inputs remains. fix(ops): scope ops expenses and payouts to the implementer's hubs in the saved project.",
  "86de8f1a0d61a57839427088d755b5173df8f343":
    "The fix is bound to a database write or component state in app/(platform)/admin/fellows/page.tsx, app/(platform)/admin/students/page.tsx. No pure function of inputs remains. fix(admin): scope admin pages and project switching to the implementer and active project.",
  "004ac84dd668eebe69066a1cccf425de259eb2b9":
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/fellow-reports/weekly-fellow-evaluation/action.ts, app/(platform)/hc/schools/[visibleId]/fellows/actions.ts. No pure function of inputs remains. fix(auth): keep fellows strictly at hub level, remove fellow borrowing across hubs.",
  "8e9eccf0bc75b62f4459f6e02a4a2ae6139b0167":
    "The fix is bound to a database write or component state in .github/workflows/e2e.yml, .gitignore. No pure function of inputs remains. fix(forms): keep typed input when saved data loads, remove duplicate ratings component and update test structures..",
  "41b98af8d1946068c40f4e7092b0c8d2774c6eda":
    "Interface wiring with no pure function of inputs. fix(admin): order admin hubs and their schools by name.",
  c4ab3d0b1ac9392d4e9fa255d82b4bedaf29ee5c:
    "The fix is bound to a database write or component state in lib/auth-options.ts. No pure function of inputs remains. fix(auth): log the underlying cause of NextAuth errors.",
  "1541eb8f7f62671a912c3e855ae030ba6e3a24b8":
    "The fix is bound to a database write or component state in app/(platform)/admin/fellows/page.tsx, app/(platform)/admin/hubs/layout.tsx. No pure function of inputs remains. fix(auth): redirect to /login on the server instead of calling the browser-only signOut.",
  cdd7eca7a05cb79bcc979c7b13148beb2784f164:
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/expenses/fellows/actions.ts, app/(platform)/ops/reporting/expenses/fellows/actions.ts. No pure function of inputs remains. fix(expenses): remove the always-disabled payout menu from the fellow expenses reports.",
  "48dfbbb2f8204dac87d01fc89300e65ec6ba02cd":
    "The fix is bound to a database write or component state in components/common/schools/schools-datatable.tsx. No pure function of inputs remains. fix(schools): render the school details dialog once for hub coordinators.",
  "1a1867cca1004bbd405aa03f0e8635841efd7bc3":
    "The fix is bound to a database write or component state in app/(platform)/fel/schools/[visibleId]/sessions/page.tsx, components/common/schools/school-fellows-page.tsx. No pure function of inputs remains. fix(schools): scope school pages to the caller's hubs.",
  f5b0b13dc057ee59337b65db66eb72f1ef792dcd:
    "The fix is bound to a database write or component state in app/(platform)/hc/schedule/context/filters-context.ts, app/(platform)/sc/schedule/components/mark-session-occurrence.tsx. No pure function of inputs remains. fix: session dialogs read empty SessionsContext defaults outside the schedule.",
  c81d9ea1babb54b619616a8d8ce62ded16db2238:
    "Interface wiring with no pure function of inputs. fix(recordings): submit to Fidelity in after() so upload and retry respond at once.",
  "7ef55d57f83c4b0578fa5227710e38e47a039aa6":
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/actions.ts, app/(platform)/ct/clinical/actions.ts. No pure function of inputs remains. fix: let report and clinical loaders throw instead of returning [].",
  "1c545a2f69d46710d87c7b59b3f745844c87885f":
    "Interface wiring with no pure function of inputs. fix: client async handlers: stuck spinners, races and hidden errors (ENG-2244).",
  "17a0a7a42fb44e571a421fac1de2a66c4ad06715":
    "The fix is bound to a database write or component state in .oxlintrc.json, app/(platform)/cl/clinical/actions.ts. No pure function of inputs remains. fix: await returned promises inside try (ENG-2241).",
  "34468aac9039184bb461f47822f66226da2c7e44":
    "The fix is bound to a database write or component state in app/(platform)/hc/supervisors/actions.ts, app/(platform)/sc/clinical/action.ts. No pure function of inputs remains. fix: save related writes together and fix bug when updating clinical case information.",
  "51647f45b6d02c0adac80ee831030c2fba4e156b":
    "The fix is bound to a database write or component state in db/client.ts, lib/hooks/use-s3-upload.tsx. No pure function of inputs remains. fix(db): survive dropped pool connections and time out stalled I/O.",
  "13f147caf95e99a01bcc2cb6d79aef00a7a5bf46":
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/[visibleId]/fellows/actions.ts, app/(platform)/sc/reporting/recordings/actions.ts. No pure function of inputs remains. fix(auth): check session and group scope on writes.",
  "134480940a4bc3766c3eeafcfcf6bbbb3edd30a8":
    "The fix is bound to a database write or component state in app/(platform)/fel/schedule/page.tsx, app/(platform)/fel/schools/page.tsx. No pure function of inputs remains. fix(auth): take action scope from the session.",
  "9b514d56ade284cdc9c72a582e5a46b28a3c1b6e":
    "The fix is bound to a database write or component state in db/schema.ts, drizzle/0008_attendance_unique_per_session.sql. No pure function of inputs remains. fix(attendance): stop duplicate fellow and supervisor attendances (ENG-2238).",
  "98a6d56344657abfa8dc30f9cd7234745c36a821":
    "The fix is bound to a database write or component state in components/common/fellow-reports/complaints/actions.ts, components/common/fellow-reports/complaints/view-edit-complaints.tsx. No pure function of inputs remains. fix(reports): let supervisors edit complaints about the fellows they supervise.",
  "5c6fb73eef8cdde8dbce7aacc312c9fb007183ee":
    "The fix is bound to a database write or component state in components/common/school-reports/session/view-edit-qualitative-feedback.tsx, components/common/student/student-attendance.tsx. No pure function of inputs remains. fix: session feedback and triage follow-ups, seed session ratings.",
  "12c1a6c3c8e4038eda3988767dbf2baac2a027c5":
    'The fix is bound to a database write or component state in .github/workflows/e2e.yml, app/(platform)/sc/reporting/recordings/actions.ts. No pure function of inputs remains. fix(recordings): move recording status writes out of the "use server" file.',
  d2772e21d8663d3c88e53ff442cb6631e892d7c6:
    "The fix is bound to a database write or component state in lib/actions/triage/index.ts. No pure function of inputs remains. fix(triage): store triage events and list supervisors under the session's hub (ENG-2232).",
  c9b1a0ff6ce7575418c0565437a18941bc6e3c62:
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/school-reports/session/actions.ts, app/(platform)/sc/reporting/school-reports/session/actions.ts. No pure function of inputs remains. fix(reports): save supervisor session feedback against the intervention session id.",
  "560db20814c937a91845379df3c03fc5cc07489f":
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/fellow-reports/complaints/page.tsx, app/(platform)/hc/reporting/fellow-reports/student-group-evaluation/page.tsx. No pure function of inputs remains. fix(auth): take hub, author and referral recipient from the session in report and referral actions.",
  "6adbf92656938e8f447521541180a33d5c001ca0":
    "The fix is bound to a database write or component state in components/common/clinical/add-new-clinical-case-form.tsx. No pure function of inputs remains. fix(clinical): save cases for existing students with any admission number.",
  "1d01ab3615e971e474e38290555e2feb4975ce6a":
    "The fix is bound to a database write or component state in app/(platform)/sc/actions.ts, app/(platform)/sc/schemas.ts. No pure function of inputs remains. fix(auth): scope triage reads, triage creation and session feedback.",
  "05649b6361b783c2c4f5878fce4ee3c80d75a0d5":
    "The fix is bound to a database write or component state in app/(platform)/cl/clinical/page.tsx, app/(platform)/hc/supervisors/actions.ts. No pure function of inputs remains. fix(auth): check caller and ownership in clinical and supervisor actions.",
  ccbbf75cfe72d93727e4300325b0fa34afbe5785:
    "The fix is bound to a database write or component state in db/schema.ts, db/seed/seed.ts. No pure function of inputs remains. fix: standardise the status(es) for the reimbursement_request table.",
  "14a4c8c48748105266f74af3dec42673e67794a1":
    "The fix is bound to a database write or component state in app/(platform)/hc/schedule/actions/supervisor-attendance.ts, app/(platform)/hc/schools/[visibleId]/fellows/actions.ts. No pure function of inputs remains. fix(auth): scope student, fellow, session, group and triage writes to the caller's hub.",
  f2baa76fc8ad39bfc77149ba9cecfcf1b0d595e4:
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/expenses/supervisors/actions.ts, app/(platform)/ops/reporting/expenses/payout-history/actions.ts. No pure function of inputs remains. fix(auth): scope payout, expense and fellow attendance actions to the caller.",
  "0771fd11d1bdcfd298bb5321e0a03fe7aac9f5d9":
    "The fix is bound to a database write or component state in drizzle/0001_backfill_typeid_ids.sql. No pure function of inputs remains. fix(db): index the cascade before rewriting ids (ENG-2164).",
  "0e699f0e1d139e6e76acb0b3606e24636d99cc59":
    "The fix is bound to a database write or component state in app/(platform)/admin/fellows/page.tsx, app/(platform)/admin/supervisors/page.tsx. No pure function of inputs remains. fix(auth): fail operations when hub scope is missing for fellows, supervisor and hub coordinators.",
  "9543466cabffb4b9b6696ca2c91309ec8a5866ff":
    "The fix is bound to a database write or component state in lib/actions/implementer.ts. No pure function of inputs remains. fix(admin): restore group student counts in fetchImplementerSupervisors.",
  "3762c34551591bcf18c7b658f380d10fe699f5bb":
    "Interface wiring with no pure function of inputs. fix(auth): stop RoleSwitcher effect firing outside development.",
  e4ce6919c121194fbca19c23cc9ddde07c49378d:
    "The fix is bound to a database write or component state in sentry.client.config.ts, sentry.edge.config.ts. No pure function of inputs remains. fix(sentry): disable tracing outside production builds.",
  cd896c51ea47c7054788595b364294b8372ed480:
    "The fix is bound to a database write or component state in .oxlintrc.json, app/(auth)/login/form.tsx. No pure function of inputs remains. fix(deps): replace deprecated recharts, react-day-picker, Sentry and zod APIs.",
  cea186eb3e728bbb646a1f0b4fb9e7eb01348b7d:
    "The fix is bound to a database write or component state in .oxlintrc.json, app/(platform)/hc/reporting/expenses/complaints/loading.tsx. No pure function of inputs remains. fix(react): move components defined during render to module scope.",
  "7390273b09e1650a4ebaa198ff094aa52cc7e37d":
    "The fix is bound to a database write or component state in .oxlintrc.json, app/(auth)/login/form.tsx. No pure function of inputs remains. fix(forms): wrap async event handlers so a rejection shows a toast.",
  b4a1ef1dfa2842d7d939de1830d5a97abfb9b1f9:
    "The fix is bound to a database write or component state in components/common/session/schedule-calendar.tsx, playwright.config.ts. No pure function of inputs remains. fix(schedule): fall back to the month view when the URL names a mode the role cannot use.",
  "3aff880e7723f9292bc95e72727b7f9d32463cf3":
    "Tooling or lint change with no product input. fix(hooks): promote react/exhaustive-deps to an error.",
  "0f7b865b0df37b24d7d4f27afcc5ee805076d304":
    "Tooling or lint change with no product input. fix(hooks): enforce react/set-state-in-effect and the no-unnecessary-use rules.",
  "7906b7784167f0f6c6a72890fec1673ad69450e0":
    "Interface wiring with no pure function of inputs. fix(attendance): pick the default session from the date-sorted selectable list.",
  "7c779eb39f415cf2cf8ec7ec3b1727aa4d9cdba0":
    "Tooling or lint change with no product input. fix(lint): enforce additional oxlint correctness rules.",
  a2d2253b503d82a3eb86fa0793563f1cd58b5bce:
    "The fix is bound to a database write or component state in components/common/membership-switcher.tsx, components/common/project-switcher.tsx. No pure function of inputs remains. fix(auth): stop personnel over-fetch leaking the org roster.",
  a330b791e9d34d5d2645581979d97d19094a8391:
    "The fix is bound to a database write or component state in .github/workflows/e2e.yml, app/api/s3/presigned/route.ts. No pure function of inputs remains. fix: fix issue where users could spoof the session and upload files to s3 bucket. Also fixes permissions for s3 operations.",
  "5f648b9c94c1c9627c92aa635d6a65dfe2d15372":
    "The fix is bound to a database write or component state in app/auth.ts, proxy.ts. No pure function of inputs remains. fix(auth): keep database access out of the proxy.",
  "12318a8dfc325053b517e5062b0997477152332e":
    "Interface wiring with no pure function of inputs. fix(api): require authenticated session for S3 presigned URL route.",
  "41a77c6007e9d6550173d20afd69121b32aed0df":
    "Interface wiring with no pure function of inputs. fix(student-attendance):restrict triage actions to fellows in the attendance UI.",
  a81f0d61c1c9ce684cb6521cf9836bc504762b04:
    "Interface wiring with no pure function of inputs. fix(lint-error):fix use state error in ui components.",
  f8613ac0f8ff62d07aba3bba2480a01791ca4ed1:
    'Interface wiring with no pure function of inputs. fix(schools-nav): hide "Files" tab under schools for fellows.',
  "708003602fc7ac1ac994607151323f29ada4d1d1":
    "The fix is bound to a database write or component state in .github/workflows/e2e.yml, next.config.js. No pure function of inputs remains. fix(cleanup): remove references to deleted shamiridigitalhub-public S3 bucket.",
  d73e455f0c38a380ad43aaa5629d8f390757b182:
    "Interface wiring with no pure function of inputs. fix(variable-renaming):refractored underscore names to selectedX.",
  "3fe462aef1b7b480ef2beb278fc33dbd18f796c7":
    "The fix is bound to a database write or component state in lib/actions/ticket/index.ts, lib/actions/ticket/types.ts. No pure function of inputs remains. fix(ticket):refactor ticket authorization and escalation resolution.",
  "1af736c8c22b6ab3e431c9cc3ac229f8a0450fae":
    "Interface wiring with no pure function of inputs. fix(lint-error):refactor state synchronization patterns in views.",
  "34a8efcb2414469e55aeb1a4ae7bbb322d7e00f4":
    "Interface wiring with no pure function of inputs. fix(lint-error):refactor datatable components to remove derived state.",
  e5aec3c08a1b4d56ff0006cd14595db89e1b4bd5:
    "Interface wiring with no pure function of inputs. fix(lint-use-effect):Refactor derived state effects in sessions datatable.",
  "973f2728969e4b1508ed2090ef73d0ca7416d51f":
    "The fix is bound to a database write or component state in components/common/session/session-list.tsx, lib/actions/file/student-attendance/index.ts. No pure function of inputs remains. fix(attendance-uploads):Require minimum attendance before upload.",
  "919111b142a62fa8b0db868b5bd854b98a7032e4":
    "Interface wiring with no pure function of inputs. fix(fellows-datatable): eliminate cascading renders causing hook lint errors.",
  "38a0460661c77d48243813981561b03659f5df8c":
    "The fix is bound to a database write or component state in lib/utils/pdf/images-to-pdf.ts. No pure function of inputs remains. fix(attendance-uploads): correct image orientation in attendance PDFs.",
  dc81312da3d8298d65bb01f0f8a173421c7c8c51:
    "The fix is bound to a database write or component state in env.ts. No pure function of inputs remains. fix(s3): prevent ZodError when S3_STUDENT_ATTENDANCE_BUCKET is unset.",
  f97a781b523049c7a86b796937a5432b4efd8f5d:
    "Interface wiring with no pure function of inputs. fix(student-details):disabled questionaire type field for fellows.",
  c9dd2187543a5fb03131975a9b2de3ce7d74591c:
    "Interface wiring with no pure function of inputs. fix(fellows): implement stable fellow ordering in supervisor SC view.",
  "3ff2d0622f52e5f77f87e51d58cb672afc647e83":
    "Interface wiring with no pure function of inputs. fix(datatable): memoize columns and action cells to prevent cascading re-renders.",
  b788cbb28a1a68f18b4db9afef0afac44b5eecf6:
    "Interface wiring with no pure function of inputs. fix(students): update admission number field to restrict editing for fellows in student details form.",
  "9c4fdcad492727fbcbdbf5a9c633e462dfb93b84":
    "Interface wiring with no pure function of inputs. fix(students): restrict fellows from editing questionnaire type visibility in student info form.",
  "9c1dffd29205338271a6c5505aa897d080f7dfb2":
    "Interface wiring with no pure function of inputs. fix(student): restrict fellows to creating only new student questionnaire types.",
  "2d99268f032b5f12e514cfaf407c23aa825c5db2":
    "Interface wiring with no pure function of inputs. fix(schedule): sync list view date range with previous mode.",
  f858209f47accc11b263f8ef2d96e15d9e62ab23:
    "The fix is bound to a database write or component state in app/(platform)/admin/students/page.tsx, components/charts/students-charts.tsx. No pure function of inputs remains. fix(admin-students): show accurate student stats and charts.",
  fb58d1e06738d4faea3255a4b289068a200b9980:
    "Interface wiring with no pure function of inputs. fix(fellow-evaluation): correct fellow ID on submit and reset form when dialog opens.",
  "434892dab4f2ba56f220038d6a56f19b119f00f9":
    "Interface wiring with no pure function of inputs. fix: filter supervisor expenses by active project (ops).",
  b0e6c0d4213609bb8b8084c073c05b4b7e9051d1:
    "Interface wiring with no pure function of inputs. fix(fellow-reports): improve student group evaluation fetch.",
  "6f81383cb524b080e528b69435e6fa4c1a8e0c05":
    "Interface wiring with no pure function of inputs. fix(admin): display weekly session report; set view mode; minor styling changes.",
  "43c2fa0a9e4b4cb7ebd95e49a7a87086db5c80c0":
    "Interface wiring with no pure function of inputs. fix: refresh sessions after canceling and rescheduling.",
  "94548892146a5e5877d8fa3340da1856ea56606f":
    "Interface wiring with no pure function of inputs. fix(recordings): fellow select input height on upload recording form (ENG-1402).",
  "5dbd6367eebc45a30c67259c1d19578b808926e1":
    "Interface wiring with no pure function of inputs. fix(admin): exclude data leads from hub managers list (ENG-1401).",
  d4240cb19d12c3acd3af450a6dc3cfd590ae054b:
    "The fix is bound to a database write or component state in app/(auth)/layout.tsx, app/(auth)/login/page.tsx. No pure function of inputs remains. fix(sc): restore missing session actions for supervisors (ENG-1386 + ENG-1390).",
  "99dee97d4245b47df38036e911f203a1ae160854":
    "The fix is bound to a database write or component state in components/common/session/admin-schedule-calendar.tsx, components/common/session/schedule-calendar.tsx. No pure function of inputs remains. fix(sessions): refresh sessions when switching projects (ENG-1380).",
  "73e650faafb5ea3e0304c6ee818f0189386f0e08":
    "The fix is bound to a database write or component state in app/auth.ts, app/layout.tsx. No pure function of inputs remains. fix(auth): resolve N+1 queries for session and default project.",
  "53b36b3abaad894aee4e2d2b937ff3fb5310635d":
    "The fix is bound to a database write or component state in components/common/student/columns.tsx, components/common/student/schemas.ts. No pure function of inputs remains. fix(student): handle questionnaireType default value.",
  "60fc1be0ed8b6fb44838198d7be0844275a7c783":
    "Interface wiring with no pure function of inputs. fix(schedule): use visible range for calendar session refetch (ENG-1367).",
  "93cb8033583e31434dc8b24a74f51cc6368a82bc":
    "Interface wiring with no pure function of inputs. fix(bug):short-circuiting conditional rendering.",
  c6129b1590dd6bd31f297040d885c0f2914ba35f:
    "Interface wiring with no pure function of inputs. fix(perf): remove unnecessary studentAttendances include from currentFellow().",
  "4cdc56e1ef7b809cb0088cf77745a1b4c94079b3":
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/expenses/supervisors/components/approve-expense.tsx, app/(platform)/hc/schools/components/weekly-hub-report-button-and-form.tsx. No pure function of inputs remains. fix(bug):  forms not having validations and resolve infinite loading on submit.",
  "3ed6621294f37eb83eef0feebbc81210caa81db5":
    "The fix is bound to a database write or component state in lib/constants.ts. No pure function of inputs remains. fix(constants): update CURRENT_PROJECT_ID.",
  "32be7d83f4889acd35ee379b49353a94fdd4b7ac":
    "Tooling or lint change with no product input. fix(ci): skip AWS env validation in CI environment.",
  d0462999de520d4250d5fd8ca7a1ba07b42b0150:
    "Interface wiring with no pure function of inputs. fix: adding reactmemo to chartarea component.",
  f84c3a939469bb1bd09cb92a4d27f01359a1b7c1:
    "The fix is bound to a database write or component state in app/(platform)/sc/recordings/components/upload-recording-dialog.tsx, app/api/files/upload/route.ts. No pure function of inputs remains. fix(s3): replace next-s3-upload with custom presigned URL implementation.",
  "4acb7f623254ae8d5d55ac881debec3bcebb4416":
    "Interface wiring with no pure function of inputs. fix(upload): add missing imports to the upload record button and view feedback button.",
  "5245f25ac34e82f21f4dbf80eb3226b0d177b1f4":
    "The fix is bound to a database write or component state in app/(auth)/login/form.tsx, app/(platform)/admin/hubs/components/hubs-datatable.tsx. No pure function of inputs remains. fix(lint): enforce noFloatingPromises biome rule.",
  "8712c120ae4d1620ba9ceb387c4b76a62157b328":
    "Interface wiring with no pure function of inputs. fix(lint): enforce noAccumulatingSpread biome rule.",
  df78a205aa48d96ae2d95766f8a139153c8a133a:
    "Interface wiring with no pure function of inputs. fix(lint): replace findIndex with indexOf for simple equality check.",
  e227e6c504dd0f635f2344b308cc084ee03a98b2:
    "The fix is bound to a database write or component state in app/(platform)/hc/reporting/expenses/supervisors/actions.ts, app/(platform)/ops/reporting/expenses/supervisors/actions.ts. No pure function of inputs remains. fix(lint): add explicit radix parameter to parseInt calls.",
  "4140cdfb007fa103e6919015f1b8bbb7acc7f794":
    "Interface wiring with no pure function of inputs. fix(lint): remove redundant cookie clearing, rely on NextAuth signOut.",
  d17dca3e0f37d3e5a640415710e8f1c28070fd4e:
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/actions.ts, app/(platform)/sc/schools/actions.ts. No pure function of inputs remains. fix(lint): enforce useIterableCallbackReturn biome rule (#553).",
  b148fff21d81754e1dccff02fe2ca22742440221:
    "The fix is bound to a database write or component state in app/(platform)/cl/fellows/components/columns.tsx, app/(platform)/ct/fellows/components/columns.tsx. No pure function of inputs remains. fix(lint): enforce noUnusedFunctionParameters biome rule.",
  "80e131c63901c20c1c2b78c964eb62abd2725449":
    "The fix is bound to a database write or component state in biome.json, components/common/schools/school-table-dropdown.tsx. No pure function of inputs remains. fix(lint): enforce noUselessFragments biome rule.",
  d25a241d186cfe5fb699c9a92afe7ab27df7f470:
    "Interface wiring with no pure function of inputs. fix(api): resolve race condition in students CSV upload route.",
  f6594459788a009144f77eca609203697f29cb6c:
    "The fix is bound to a database write or component state in biome.json, commands/invite-user.ts. No pure function of inputs remains. fix(lint): enforce useDateNow biome rule.",
  "82ab9b66c2da3524c256a32f817d04f794ab740a":
    "The fix is bound to a database write or component state in biome.json, components/common/schools/columns.tsx. No pure function of inputs remains. fix(lint): enforce useTemplate biome rule.",
  c79a7d8f88639f58b7a8c5e16870399a30b20735:
    "The fix is bound to a database write or component state in biome.json, components/common/fellow/attendance-history.tsx. No pure function of inputs remains. fix(lint): enforce useOptionalChain biome rule.",
  "09b33926dd5411aa51bbec20bf0ec8dd06357de3":
    "The fix is bound to a database write or component state in biome.json, components/common/fellow/fellow-attendance.tsx. No pure function of inputs remains. fix(lint): enforce noUselessTernary biome rule.",
  e8375b4fda78864ee8face038b4fcbd1a230b43a:
    "The fix is bound to a database write or component state in app/(platform)/hc/fellows/components/assign-fellow-supervisor-select.tsx, app/(platform)/hc/fellows/components/columns.tsx. No pure function of inputs remains. fix(lint): enforce noBannedTypes and noExplicitAny biome rules; fix(deps): update vitest to v4.",
  "565b695608384b9e7ae9446b394a2f6672edce9a":
    "The fix is bound to a database write or component state in app/(platform)/hc/actions.ts, app/(platform)/hc/components/datatable-rating-stars.tsx. No pure function of inputs remains. fix(lint): enforce noGlobalIsNan rule and replace isNaN with Number.iâ¦.",
  ae73d4ae0f8d6661b5679d650c67d22e3f03ca21:
    "The fix is bound to a database write or component state in app/(platform)/fel/schedule/page.tsx, app/(platform)/hc/schedule/page.tsx. No pure function of inputs remains. fix(lint): remove all non-null assertion operators (!) for runtime safety.",
  "8846f79083032670c2f2ebe2430ad611619b8328":
    "Interface wiring with no pure function of inputs. fix: remove usage of the Decimal type.",
  "86dc267f497db9f4142c726d03e70a0a92c62aed":
    "The fix is bound to a database write or component state in components/common/membership-switcher.tsx, components/common/role-switcher.tsx. No pure function of inputs remains. fix: display role switcher only on DEV; display membership switcher for admins only.",
  "642ddcf0ef24c1bffa66cca7eda943bf72ba4634":
    "Interface wiring with no pure function of inputs. fix: correct disabled state handling in CommandItem component.",
  bc276fbfcab47eeeff2da73acca8c7bbb2d668d9:
    "Interface wiring with no pure function of inputs. fix: bug fixes and improvements.",
  "833a67bb222c6f553ebbf32960dbf70347d0da06":
    "Interface wiring with no pure function of inputs. fix: handle undefined and correct equality check.",
  "5ef6810182d1a137198ff8e01e0a0bc3f7750b3a":
    "Interface wiring with no pure function of inputs. fix: issue submitting group evaluations.",
  "6c7f4693ce96b475013796a8f680198a335019d7":
    "Interface wiring with no pure function of inputs. fix: invalid aria role violations in component props.",
  a1830d36c92c254bfcbac5cfb9b6836b18a22cdf:
    "Interface wiring with no pure function of inputs. fix: correct email address in error component and update clinical case treatment plan disabled state.",
  dab4e029708329b9ec18b7d119e7641e54b3d7a0:
    "Interface wiring with no pure function of inputs. fix: marking attendance response.",
  "9e900a685512ecd4b6ff3f32b2e37803914afc54":
    "Interface wiring with no pure function of inputs. fix: remove unecessary fragments from JSX components.",
  "12080b2910a98826a8566fd697eeea6c0c8b8646":
    "Interface wiring with no pure function of inputs. fix: useButtonType accessibility violations across codebase.",
  "3f7473f8cb85ca0054a435dd6adb4b10a84abd8f":
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/[visibleId]/supervisors/components/sessions-history-widget.tsx, components/common/session/list-view.tsx. No pure function of inputs remains. fix: use === instead of == and !== instead of == when doing non null/undefined comparisons.",
  ae1ea00411b83c0db0f7306616badccaf06ff4b2:
    "Interface wiring with no pure function of inputs. fix: Replace clickable div with button.",
  a7d56defd9a8f3aff077e8cce7650cb7bb9acd87:
    "Interface wiring with no pure function of inputs. fix: correct type issue and runtime safety if the clinical lead is not found.",
  e8584b8d27643d48b27fae68334d2ec32a6c5757:
    "Interface wiring with no pure function of inputs. fix: enhance user existence in users table.",
  "41ae0cf456ebe199f9a967ae995a5bcaf62993f2":
    "The fix is bound to a database write or component state in app/globals.css, components/common/group/student-group-evaluation.tsx. No pure function of inputs remains. fix: issue preventing creation of group reports.",
  e4583e3a925af569ab11a1fd2be3b32801ea788e:
    "Interface wiring with no pure function of inputs. fix: 'group_type' column on fetch query.",
  cf2afcc3c634239ba9d7c3ea8c037933770d7d8d:
    "The fix is bound to a database write or component state in app/(platform)/fel/schools/[visibleId]/students/page.tsx, app/(platform)/hc/schools/[visibleId]/students/page.tsx. No pure function of inputs remains. fix: marking student attendance before session occurred.",
  "26e2095db824d31df218ff2f5fda895f6e4988ca":
    "Presentation change with no input domain. fix: update phone number validation to allow optional input in student input.",
  "7bb5c8c7e143e000ecb723dd5189c2cc7780fafb":
    "The fix is bound to a database write or component state in app/(platform)/hc/fellows/components/columns.tsx, app/(platform)/hc/fellows/components/main-fellows-datatable.tsx. No pure function of inputs remains. fix: issue replacing fellows.",
  "50e7a713c27d5a85c672360d5855cb9eb9a7fb3a":
    "Interface wiring with no pure function of inputs. fix: refine authorization checks on treatment plan.",
  d967aedf376a3ed8e88d718fc2c9dba6ac2a541d:
    "Interface wiring with no pure function of inputs. fix: update authorization logic for creating clinical case notes.",
  ccc37682a7a22b3322957e8b4def2c77fd60111c:
    "Interface wiring with no pure function of inputs. fix: bug fixes.",
  "1facc637ad0360d755cb80b1d58910d001a1b32d":
    "Interface wiring with no pure function of inputs. fix: issue adding students to groups.",
  "266af177c09660abf80769f37ab5c846ebddf5d7":
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/actions.ts, prisma/migrations/20250513000030_update_group_names/migration.sql. No pure function of inputs remains. fix: use school initials for group naming.",
  d5a0a4473cb45460f1cfd44c39962da4954f0ff7:
    "The fix is bound to a database write or component state in app/(platform)/hc/fellows/components/main-fellows-datatable.tsx, app/(platform)/hc/supervisors/actions.ts. No pure function of inputs remains. fix: enhance user creation logic for supervisors and fellows with membership checks.",
  b521d3aaf46844180c415c8b0515b4872caa6fda:
    "Interface wiring with no pure function of inputs. fix: hide profile for ops and clinical lead.",
  "6dd2edbbdf26a7f7ee9823519e635fd117807604":
    "The fix is bound to a database write or component state in app/(platform)/hc/components/supervisor-attendance.tsx, app/(platform)/sc/schedule/components/mark-session-occurrence.tsx. No pure function of inputs remains. fix: issue marking attendance for supervision sessions + ENG-852.",
  "79372a14ca3a6110e487f7695f89b96a6d2e6598":
    "Interface wiring with no pure function of inputs. fix: set sessions occurred default value to false.",
  cc51126a697381d9811c4c1598cd683f4dd899ce:
    "The fix is bound to a database write or component state in lib/middleware/app.ts. No pure function of inputs remains. fix: redirect issue on login.",
  e98a9a7df31f201886872416cb7d395360f2f41c:
    "The fix is bound to a database write or component state in app/(platform)/hc/fellows/components/main-fellows-datatable.tsx, app/(platform)/hc/supervisors/actions.ts. No pure function of inputs remains. fix: hc training issues and bugs.",
  "64f8519d353f1348027ef6584be1be665e3ae392":
    "The fix is bound to a database write or component state in app/(platform)/hc/components/supervisor-attendance.tsx, app/(platform)/hc/schemas.ts. No pure function of inputs remains. fix: minor fixes (hc).",
  "27e98d8d5df35ee7db69e1866f88204e50d0975c":
    "The fix is bound to a database write or component state in app/(platform)/sc/schedule/components/mark-session-occurrence.tsx, lib/actions/session/session.ts. No pure function of inputs remains. fix: marking session occurrence.",
  "168d57bfd9ea526b1db158fd957e687e88fc3715":
    "The fix is bound to a database write or component state in app/globals.css, components/common/session/reschedule-session.tsx. No pure function of inputs remains. fix: creating sessions for venue locations.",
  "53603984991cd326c6f069fed984cc6a6aa781a7":
    "The fix is bound to a database write or component state in instrumentation-client.ts. No pure function of inputs remains. fix: remove sentry initialization from instrumentation-client.ts.",
  "5fee2f55d7be504c8e2c769fe870cf570d5b41ef":
    "The fix is bound to a database write or component state in components/common/session/session-list.tsx, package-lock.json. No pure function of inputs remains. fix: session_date column type to include timezone.",
  f5d9e6d950dae955744147ca40c5cf263870d194:
    "The fix is bound to a database write or component state in app/(platform)/hc/schemas.ts, app/(platform)/sc/actions.ts. No pure function of inputs remains. fix: restrict session occurrence marking to supervisors assigned + ENG-743.",
  "3a5ddf786e736505beafbf2c7042730057fd9f88":
    "Interface wiring with no pure function of inputs. fix: marking fellow attendance on sc/schools + ENG-735 + ENG-722.",
  "76370b184647b6e6e129e6dcaa9563a223ecf343":
    "The fix is bound to a database write or component state in lib/constants.ts, package.json. No pure function of inputs remains. fix: issue on testing and training deployments.",
  "0666f87fe60dd4975927e92af4633696533324cf":
    "The fix is bound to a database write or component state in app/dev-personnel-switcher.tsx, prisma/scripts/seed-v2.ts. No pure function of inputs remains. fix: ensure user emails are unique(seed file).",
  "5776a17068b73bef91f2aa3f890d3e463fd39b08":
    "The fix is bound to a database write or component state in lib/actions/student/index.ts. No pure function of inputs remains. fix: missing CURRENT_PROJECT_ID in marking student attendance.",
  "645cd6870f1100ca240fcaf05d2ca0751ecfae55":
    "The fix is bound to a database write or component state in app/api/auth/[...nextauth]/route.ts, prisma/scripts/seed-v2.ts. No pure function of inputs remains. fix(seed): fix improper role assignment during seeding.",
  "139de0a617a5ae43679dcb66a8538820697fb153":
    "The fix is bound to a database write or component state in prisma/scripts/seed-v2.ts. No pure function of inputs remains. fix: link user to implementer member.",
  d2a0e5457076941ba0be6387b360f9cd41d65b5c:
    "The fix is bound to a database write or component state in prisma/migrations/20250130144802_drop_school_implementer_table/migration.sql, prisma/schema.prisma. No pure function of inputs remains. fix: drop school implementer table.",
  "8488876cb7faa8e341591a8674cea76fd52a3210":
    "Interface wiring with no pure function of inputs. fix: navigation tab not showing default navigation on load.",
  "0ac15374074b008fe2d230a03ecf6d59665cdd80":
    "Interface wiring with no pure function of inputs. Fix filtering of dropout reasons in fellows and schools actions by checking droppedout true.",
  "47603443daa9b4391e1dc6944afcf69d7d6f8aba":
    "Interface wiring with no pure function of inputs. fix attendance issue.",
  d778f991b8b0947fdf676d582596f6dda4fca37c:
    "Interface wiring with no pure function of inputs. fix: update fellow dropout reasons.",
  "08fa2d1891344b8a3c605b99e05c1deb0002c8ef":
    "The fix is bound to a database write or component state in app/(platform)/hc/schemas.ts, app/(platform)/hc/schools/[visibleId]/supervisors/components/supervisors-datatable.tsx. No pure function of inputs remains. fix: update supervisor dropout reasons.",
  "97408815d7ef66bf0fb9cb5fb67837af9dd6d659":
    "Interface wiring with no pure function of inputs. fix: disable group evaluation action from school/fellows.",
  "1b5ac893cf7ac40c7a3fd1ad3cd12cec741df012":
    "Interface wiring with no pure function of inputs. fix: supervisor attendances not showing.",
  "90f5109646033dcc2da94fa2f744f4da01dc5b05":
    "Interface wiring with no pure function of inputs. fix: report submission values for the schools table.",
  aa3e7b74c8a766d2fece38ed6cd90d715607ec6c:
    "Interface wiring with no pure function of inputs. fix: Fixes ENG-451, ENG-456 and ENG-453.",
  d66c98676a134153675cbe8d9da7097b499c7465:
    "The fix is bound to a database write or component state in prisma/migrations/20241118090702_alter_supervisor_attendances/migration.sql. No pure function of inputs remains. fix:alter_supervisor_attendances marked by.",
  cae15cb2bd064dcee22f78110218a1249432198a:
    "The fix is bound to a database write or component state in app/(platform)/hc/components/supervisor-attendance.tsx, app/(platform)/hc/context/supervisor-attendance-dialog-context.ts. No pure function of inputs remains. fix: mark supervisor attendances.",
  adbaec328e3ab65ad64974d5ba08d6a0e84f6111:
    "Interface wiring with no pure function of inputs. fix: ensure the layout logic does not penalize any route starting with sc for supervisors.",
  e25621560c69e2a31b19c109eae93c1c9b6f26f0:
    "The fix is bound to a database write or component state in app/(platform)/hc/components/reschedule-session.tsx, app/(platform)/hc/schedule/_components/schedule-calendar.tsx. No pure function of inputs remains. fix: remove duration input from create and reschedule session.",
  "0b71877cd48818e49e2d1390c220674989326458":
    "The fix is bound to a database write or component state in app/(platform)/hc/schedule/_components/schedule-new-session-form.tsx, app/(platform)/hc/schedule/actions/session.ts. No pure function of inputs remains. fix: validation on create session form; styling.",
  "9308ddad282072e3579c3ac205405db984a6703f":
    "Interface wiring with no pure function of inputs. fix: show accurate hub stats.",
  d27533696548823f4fd4eaee7ff0bb0efe361b12:
    "Interface wiring with no pure function of inputs. fix: title on month view on schedule calendar.",
  "173b11fdfdefb7ad22a5759a47528de036a8c2e6":
    "The fix is bound to a database write or component state in lib/actions/student/index.ts. No pure function of inputs remains. fix: add fellowId and supervisorId when adding students.",
  "46da1ba7439e092ddc4a736b69e0767f922b8768":
    "Interface wiring with no pure function of inputs. fix: console warnings on sc/fellows table.",
  "668e1d5cf279a081e5877720e742d754a93518b7":
    "Interface wiring with no pure function of inputs. fix: styling on dev-personnel-switcher.tsx.",
  c0a29c7f3ce2ff9a4e4aa340df6adb9eae1715bd:
    "The fix is bound to a database write or component state in app/(platform)/hc/schools/components/schools-datatable.tsx, app/(platform)/hc/schools/page.tsx. No pure function of inputs remains. fix: update the spacing between table actions and table and minor cleanup on the sc/fellows page.",
  "4e8e45ef2d2ab584e5a65a761093acd443f31309":
    "Interface wiring with no pure function of inputs. fix merge conflicts.",
  "29352b915211267eff3d01080a640785968d51a6":
    "Presentation change with no input domain. fix validation for multiple phone number inputs.",
  "081cf1315056aff35b350bfebbd7176532403d5f":
    "Presentation change with no input domain. fix validation for multiple phone number inputs.",
  "7c3c524052ea69b83c04af59d7a9ebd2bb2605d2":
    "Interface wiring with no pure function of inputs. fix bug on school-info-provider.tsx.",
  b47b9dc038a3e2a833ba09aac11c4ae4c02ecf5f:
    "The fix is bound to a database write or component state in app/(platform)/hc/schedule/_components/table-view.tsx, lib/actions/fetch-fellow-attendances.ts. No pure function of inputs remains. fix typecheck errors.",
  "6f22e25a22211f58fc8ab224954f1cedc5c7ba41":
    "Interface wiring with no pure function of inputs. fix zod assertion for cron job when passing effectiveDate parameter.",
  fdbbfe109ddc0e0c5673e92422348ad2a8ce5fbf:
    "Interface wiring with no pure function of inputs. fix: filter supervisors by implementer.",
  "4ce0554abffe81cb8ce23f8a087dc49010ecc0f1":
    "Interface wiring with no pure function of inputs. fix(fellow-substitution-dialog.tsx): add schoolId as a dependency in useEffect to ensure fellow attendances are initialized whenever schoolId changes.",
  "8dcd23a4883604c91532497bafda61d98e8dacb4":
    "The fix is bound to a database write or component state in prisma/scripts/seed.ts. No pure function of inputs remains. fix build.",
  "46994d778e34ee297a020822d273940f16dfd997":
    "The fix is bound to a database write or component state in vercel.json. No pure function of inputs remains. fix email at 8am UTC / 11am EAT instead of every minute.",
  ebf2e4c01a918c43cb18cb1195364886e7516047:
    "Interface wiring with no pure function of inputs. fix build.",
  "4d7b6c62c86baa765e88baf2497a8508c5edb3db":
    "Interface wiring with no pure function of inputs. fix(route.ts): remove hardcoded email addresses and use defined variables for better maintainability feat(route.ts): remove slice method to process all supervisors instead of a subset for complete payout calculation.",
  "6bfbfbd051185fb2bf3d85376bea571c939c1799":
    "Interface wiring with no pure function of inputs. fix mobile nav display.",
  "209c1f2d8db11accb6cbf84ea3e6113e72eed113":
    "The fix is bound to a database write or component state in app/(platform)/(dashboard)/page.tsx, app/(platform)/hub-coordinator-view.tsx. No pure function of inputs remains. fix attendance status fetch logic.",
  b9faf3d8a2db07e653bbd0af6b4ca31c76ce5f81:
    "Interface wiring with no pure function of inputs. fix attendance marking payout period bug.",
  "2eb896c23dff5685c140a8bb97dd35b5c0b873c5":
    "Interface wiring with no pure function of inputs. fix typeerror.",
  "8c536519a275c7d55b36ac07f3e43b8775b25fc8":
    "Interface wiring with no pure function of inputs. fix accidental change.",
  aa1a7201536dbb26c83072e880b21dc42613b23c:
    "Interface wiring with no pure function of inputs. fix: incorrect dirty form checker.",
  "869388a0a4f14070995a2566d2fc1c2a20245f0d":
    "Interface wiring with no pure function of inputs. fix(route.ts): uncomment user object spread in sessionUser to ensure user data is included in the session.",
  dca621762eabdb8b553b3939e7fc04df2009c92e:
    "The fix is bound to a database write or component state in app/api/auth/[...nextauth]/route.ts, app/auth.ts. No pure function of inputs remains. fix: profile switcher.",
  ff5b703639f3c5bde73b43c58fcda38f9647ceb9:
    "Interface wiring with no pure function of inputs. fix(refund-form.tsx): correct error message for school field from 'Please enter the receipt url.' to 'Please select a school.' to provide accurate validation feedback.",
  "934b23512ebdc14a708e2325699d0e322e6d4d7f":
    "Interface wiring with no pure function of inputs. fix(refund-form.tsx): add null checks to prevent potential crashes when fetching schools by hubId feat(refund-form.tsx): improve error handling in fetchHubSchools function to ensure app stability.",
  "89feb67ab9c9abd6a0d8d3386e1e2ca1fa7c2bd5":
    "Interface wiring with no pure function of inputs. Fix school field validation error in refund form.",
  "2f11cede00d26400acfb8b548fa5de482afd50ab":
    "Interface wiring with no pure function of inputs. Fix school field validation in refund form.",
  b625c93141719c11837799d7607c8de4c4be3469:
    "Interface wiring with no pure function of inputs. Fix formatting in edit-profile page.",
  "5e7099554485349fdf2f9a27007c73a797fd4351":
    "Interface wiring with no pure function of inputs. fix emergency grading options on presenting issues.",
  "627b0aac8887ec9020b447b4d6cc5d332cf696f3":
    "Interface wiring with no pure function of inputs. Fix clip-path attribute in Icons component.",
  "44f62147fedfda3ebdd33932d45cf56e196fb620":
    "Interface wiring with no pure function of inputs. Fix show more button condition.",
  "18ed21193d3401fa7fe4a883b1b484cfe34c76f6":
    'Interface wiring with no pure function of inputs. Fix "Show More" button logic in reimbursement-requests.tsx.',
  "9942072de6c7df58fc7e7c0b9f99d4a41e2d188b":
    "Interface wiring with no pure function of inputs. Fix show more button in reimbursement-requests component.",
  "1dddf4eb6bf3e1977ca0244bbc3b83592b4645fc":
    "Interface wiring with no pure function of inputs. Fix required_error message in FormSchema.",
  "878a3281bc9ca5a7eb4bc9d7697fc997d2476dab":
    "Build repair with no product input. fixed build issues.",
  "08cde42b16725c2fc28c321ca043ee64770f03e6":
    "The fix is bound to a database write or component state in prisma/migrations/20231113212351_fix_combination_idx_make_unique/migration.sql, prisma/schema.prisma. No pure function of inputs remains. Fix unique constraint on intervention_sessions table..",
  "7542135ec687251af3fc66c8fabd1cacfb2c0793":
    "The fix is bound to a database write or component state in .env.production, .github/workflows/playwright.yml. No pure function of inputs remains. fix types.",
};
