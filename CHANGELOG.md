# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [2.21.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.20.0...v2.21.0) (2026-12-18)

### Features

- add the TEACHER role and an empty /teacher area ([#1174](https://github.com/Shamiri-Institute/digitalhub/issues/1174)) ([2464511](https://github.com/Shamiri-Institute/digitalhub/commit/2464511041d72a1e78d6f4bc2434adb434d09bba))
- let clinical leads add, edit and replace school teachers ([#1177](https://github.com/Shamiri-Institute/digitalhub/issues/1177)) ([3e284e6](https://github.com/Shamiri-Institute/digitalhub/commit/3e284e6caac632273411b58bd0b4389f7bffd979))
- let the clinical team manage referral facilities ([#1176](https://github.com/Shamiri-Institute/digitalhub/issues/1176)) ([ec2294b](https://github.com/Shamiri-Institute/digitalhub/commit/ec2294b6eb984cfa3dc8517662b742947ce69c12))
- **notifications:** in-app notifications with a header bell, starting with ticket events ([#1185](https://github.com/Shamiri-Institute/digitalhub/issues/1185)) ([2da887a](https://github.com/Shamiri-Institute/digitalhub/commit/2da887a368b3f55804a919a70eb6eb67dcc17ddf))
- **teacher-referrals:** clinical lead referral overview and support requests ([#1187](https://github.com/Shamiri-Institute/digitalhub/issues/1187)) ([846c8e2](https://github.com/Shamiri-Institute/digitalhub/commit/846c8e238e973df5d908360d5a9f1ddbc62dce2c))
- **teacher-referrals:** clinical team referral queue and actions ([#1180](https://github.com/Shamiri-Institute/digitalhub/issues/1180)) ([4484e96](https://github.com/Shamiri-Institute/digitalhub/commit/4484e96de12c00c4b4de2ebb657a7b6bf1d410ca))
- **teacher-referrals:** clinical team sees referrals waiting on consent or going on their own ([#1186](https://github.com/Shamiri-Institute/digitalhub/issues/1186)) ([9724abb](https://github.com/Shamiri-Institute/digitalhub/commit/9724abbf17e288574d5149b3cf583867e7d2d890))
- **teacher-referrals:** referral data model and status transitions ([#1178](https://github.com/Shamiri-Institute/digitalhub/issues/1178)) ([bcced7a](https://github.com/Shamiri-Institute/digitalhub/commit/bcced7a089c7f5195920f1d559c5960f7050ccd6))
- **teacher-referrals:** report an emergency on a student's open referral ([#1189](https://github.com/Shamiri-Institute/digitalhub/issues/1189)) ([31dc920](https://github.com/Shamiri-Institute/digitalhub/commit/31dc9205b9da5d611a151cccb2675613c72551aa))
- **teacher-referrals:** teacher follow-through (reply, rebook, follow-ups, close, support) ([#1184](https://github.com/Shamiri-Institute/digitalhub/issues/1184)) ([54cec70](https://github.com/Shamiri-Institute/digitalhub/commit/54cec70812c1e63232e1de50d5dad909cb919f3f))
- **teacher-referrals:** teacher home, referral list and detail ([#1181](https://github.com/Shamiri-Institute/digitalhub/issues/1181)) ([b68ef05](https://github.com/Shamiri-Institute/digitalhub/commit/b68ef0584c605a95de1e0b7a42331e6150864f0e))
- **teacher-referrals:** teacher starts a referral ([#1179](https://github.com/Shamiri-Institute/digitalhub/issues/1179)) ([fcf5899](https://github.com/Shamiri-Institute/digitalhub/commit/fcf589996ff3e92eb29e43195348c011b36f26d7))

### Bug Fixes

- **survey:** keep builder work safe across switches, lost saves and refused saves ([#1143](https://github.com/Shamiri-Institute/digitalhub/issues/1143)) ([fd18b74](https://github.com/Shamiri-Institute/digitalhub/commit/fd18b7453d4145071989ad3be55636b443131c20))

## [2.20.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.19.3...v2.20.0) (2026-12-15)

### Features

- ask for cookie consent before optional tracking ([#1173](https://github.com/Shamiri-Institute/digitalhub/issues/1173)) ([c887254](https://github.com/Shamiri-Institute/digitalhub/commit/c88725449e369380a063ca2f81721288cac77071))

## [2.19.3](https://github.com/Shamiri-Institute/digitalhub/compare/v2.19.2...v2.19.3) (2026-12-14)

## [2.19.2](https://github.com/Shamiri-Institute/digitalhub/compare/v2.19.1...v2.19.2) (2026-12-14)

### Bug Fixes

- **student:** restrict student query column projections sent to browser ([#1171](https://github.com/Shamiri-Institute/digitalhub/issues/1171)) ([0fd6ff8](https://github.com/Shamiri-Institute/digitalhub/commit/0fd6ff883f81846033a9a5dbd83f86a41d310f4a))

## [2.19.1](https://github.com/Shamiri-Institute/digitalhub/compare/v2.19.0...v2.19.1) (2026-12-14)

### Bug Fixes

- **actions:** reject a server-action catch that drops its error ([#1167](https://github.com/Shamiri-Institute/digitalhub/issues/1167)) ([2b012f7](https://github.com/Shamiri-Institute/digitalhub/commit/2b012f70c249fce3938b2bdbe44eb12b040afd14))
- **lint:** reject parsing a non-ISO date string with Date ([#1169](https://github.com/Shamiri-Institute/digitalhub/issues/1169)) ([6b2a016](https://github.com/Shamiri-Institute/digitalhub/commit/6b2a016eacd9f2669bd757f2bb586d7354d9b0ef))

## [2.19.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.18.0...v2.19.0) (2026-12-10)

### Features

- **recordings:** listen to the recording from its transcript and feedback ([#1160](https://github.com/Shamiri-Institute/digitalhub/issues/1160)) ([3f72286](https://github.com/Shamiri-Institute/digitalhub/commit/3f7228664f1af812cc5c5480e8a24c79f1128968))

### Bug Fixes

- **actions:** stop showing a caught error's message ([#1155](https://github.com/Shamiri-Institute/digitalhub/issues/1155)) ([f7e221a](https://github.com/Shamiri-Institute/digitalhub/commit/f7e221a4bf850231f09967cf0041f888edcecd68))
- **types:** drop the session report ts-expect-error ([#1156](https://github.com/Shamiri-Institute/digitalhub/issues/1156)) ([fa01e9a](https://github.com/Shamiri-Institute/digitalhub/commit/fa01e9acad04b6793c457c2598ec325242152351))
- **ui:** reject console.log in app and components ([#1157](https://github.com/Shamiri-Institute/digitalhub/issues/1157)) ([80c0393](https://github.com/Shamiri-Institute/digitalhub/commit/80c03936f56a71d571df24b5cd8fc37baa54cc06))

## [2.18.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.17.0...v2.18.0) (2026-12-10)

### Features

- **observability:** close Sentry error blind spots and add OTEL pipeline spans ([#1148](https://github.com/Shamiri-Institute/digitalhub/issues/1148)) ([260f6be](https://github.com/Shamiri-Institute/digitalhub/commit/260f6bee5deea854c536474bbeaf7cf9e9a84cb9))

### Bug Fixes

- **attendance:** show the attendance option labels again ([#1151](https://github.com/Shamiri-Institute/digitalhub/issues/1151)) ([f80d4d4](https://github.com/Shamiri-Institute/digitalhub/commit/f80d4d4616cc44deb05c92b73b3a1eaa44265f30))
- **clinical:** keep the footer at the bottom of the clinical cases page ([#1152](https://github.com/Shamiri-Institute/digitalhub/issues/1152)) ([9177fff](https://github.com/Shamiri-Institute/digitalhub/commit/9177fff41d0213c42de52c33aacf13e9814ea868))
- **db:** catch every drop migration without a leading lock_timeout ([#1139](https://github.com/Shamiri-Institute/digitalhub/issues/1139)) ([fad2fd1](https://github.com/Shamiri-Institute/digitalhub/commit/fad2fd1f09b419752e1e7ee39fb052418bc8d7a2))
- **db:** refuse to reset a preview database another branch owns ([#1140](https://github.com/Shamiri-Institute/digitalhub/issues/1140)) ([e067bfb](https://github.com/Shamiri-Institute/digitalhub/commit/e067bfbbce6cdbf4058a1312b2b8ecd0c78abe9c))
- **layout:** keep the page footer at the bottom of every page ([#1154](https://github.com/Shamiri-Institute/digitalhub/issues/1154)) ([1243815](https://github.com/Shamiri-Institute/digitalhub/commit/1243815cdb4a700ab0b5e63528c1ba1b779ff4e9))
- **observability:** report unexpected server-action errors to Sentry, and redact database errors ([#1149](https://github.com/Shamiri-Institute/digitalhub/issues/1149)) ([29956e5](https://github.com/Shamiri-Institute/digitalhub/commit/29956e58c134fdb5af8db90eba1a74c691d68309))
- **payouts:** date a payout statement by when it is written ([#1142](https://github.com/Shamiri-Institute/digitalhub/issues/1142)) ([d10394b](https://github.com/Shamiri-Institute/digitalhub/commit/d10394b23857e676de8f807bf66563957136dc63))
- **schedule:** parse the session start time so Safari can schedule and reschedule sessions ([#1153](https://github.com/Shamiri-Institute/digitalhub/issues/1153)) ([f30070d](https://github.com/Shamiri-Institute/digitalhub/commit/f30070dc3f074380f64a0726a9d3c4dda01efc96))
- **students:** re-check school and group inside a student's transfer and move ([#1141](https://github.com/Shamiri-Institute/digitalhub/issues/1141)) ([f37e446](https://github.com/Shamiri-Institute/digitalhub/commit/f37e446e9bec47205f37e703e65da9e3f19397cc))
- **triage:** stop the two triage-referral e2e tests failing on dev ([#1147](https://github.com/Shamiri-Institute/digitalhub/issues/1147)) ([67981d0](https://github.com/Shamiri-Institute/digitalhub/commit/67981d096fa0669bb6859986acda4345785a8c21))

## [2.17.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.16.0...v2.17.0) (2026-12-09)

### Features

- **survey:** place unidentified pages by their printed code, and list missing pages ([#1116](https://github.com/Shamiri-Institute/digitalhub/issues/1116)) ([1bac67f](https://github.com/Shamiri-Institute/digitalhub/commit/1bac67fb833bd04546caf3cf9072248ff92820c1))
- **survey:** run an upload the pipeline stopped again once, automatically ([#1144](https://github.com/Shamiri-Institute/digitalhub/issues/1144)) ([4784059](https://github.com/Shamiri-Institute/digitalhub/commit/4784059aa32412a50b1f558bad68173a877143ba))
- **survey:** set aside scanned pages that aren't survey pages, and name people in copy history ([#1117](https://github.com/Shamiri-Institute/digitalhub/issues/1117)) ([6f500e0](https://github.com/Shamiri-Institute/digitalhub/commit/6f500e0ee80e75926c76bee2ccb3a944b9f9d14a))
- **survey:** show progress by hub and school, and export chosen versions and copies as CSV ([#1111](https://github.com/Shamiri-Institute/digitalhub/issues/1111)) ([9ffcfc9](https://github.com/Shamiri-Institute/digitalhub/commit/9ffcfc99a7d709a94df6b4a8fd68600016cdc12a))
- **survey:** verify and reopen a copy from its own page ([#1115](https://github.com/Shamiri-Institute/digitalhub/issues/1115)) ([b51f1eb](https://github.com/Shamiri-Institute/digitalhub/commit/b51f1eb5d190e13da87bd9dc8febfbda574accdb))

### Bug Fixes

- **auth:** sign out archived fellows and supervisors ([#1133](https://github.com/Shamiri-Institute/digitalhub/issues/1133)) ([859cfa6](https://github.com/Shamiri-Institute/digitalhub/commit/859cfa647bd44a228dc8a09acb4fbbe8c5fb315d))
- **auth:** sign out fellows and supervisors who drop out ([#1131](https://github.com/Shamiri-Institute/digitalhub/issues/1131)) ([f9e7d33](https://github.com/Shamiri-Institute/digitalhub/commit/f9e7d33924511c21c1b7521498106443d20308e0))
- **auth:** stop profile edits from moving a shared login's email ([#1126](https://github.com/Shamiri-Institute/digitalhub/issues/1126)) ([299748b](https://github.com/Shamiri-Institute/digitalhub/commit/299748bd10c1df8cb35632a2d2369f06dc16da6a))
- **db:** fail db:check when the migration journal is out of order ([#1129](https://github.com/Shamiri-Institute/digitalhub/issues/1129)) ([97f8a81](https://github.com/Shamiri-Institute/digitalhub/commit/97f8a811bb41c36ccab347a6d8db67970f5c3795))
- **payouts:** list fellows with no supervisor in a payout's breakdown ([#1128](https://github.com/Shamiri-Institute/digitalhub/issues/1128)) ([edb504d](https://github.com/Shamiri-Institute/digitalhub/commit/edb504d07dce8cd2b8141bb1a40af3a6017bccee))
- **schedule:** keep calendar navigation buttons in place across periods ([#1112](https://github.com/Shamiri-Institute/digitalhub/issues/1112)) ([1d06350](https://github.com/Shamiri-Institute/digitalhub/commit/1d0635064f4f163642e02539935402f6d08b2472))
- **sessions,clinical:** stop two submits at once from saving duplicates ([#1134](https://github.com/Shamiri-Institute/digitalhub/issues/1134)) ([9f3a4d7](https://github.com/Shamiri-Institute/digitalhub/commit/9f3a4d77566061da6c3da98518202e98ce72120a))
- **survey:** refuse a number range its digit boxes can't hold ([#1137](https://github.com/Shamiri-Institute/digitalhub/issues/1137)) ([788fb5f](https://github.com/Shamiri-Institute/digitalhub/commit/788fb5f03262f0059356796ee7bbe4844dc8728b))
- **triage:** stop sending fellows the referred supervisor's record ([#1127](https://github.com/Shamiri-Institute/digitalhub/issues/1127)) ([2a0fa9b](https://github.com/Shamiri-Institute/digitalhub/commit/2a0fa9b4df3a43bd4c6338e84625609f51f9c6d2))
- **ui:** keep menus, selects and popovers still while they open ([#1113](https://github.com/Shamiri-Institute/digitalhub/issues/1113)) ([0f94c89](https://github.com/Shamiri-Institute/digitalhub/commit/0f94c89ce624a26e988a31d747044eafed117247))

## [2.16.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.15.0...v2.16.0) (2026-11-26)

### Features

- **tickets:** comments with files, and a ticket page built around the conversation ([#1104](https://github.com/Shamiri-Institute/digitalhub/issues/1104)) ([d3023df](https://github.com/Shamiri-Institute/digitalhub/commit/d3023dfa24ef51690202383f1c6f06ca51d57076))

### Bug Fixes

- **ui:** fix the pre-existing issues the Base UI audit found ([#1109](https://github.com/Shamiri-Institute/digitalhub/issues/1109)) ([a81b859](https://github.com/Shamiri-Institute/digitalhub/commit/a81b859a20c06ebc5ae1d7ac1e642caaeb52c14b))

## [2.15.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.14.0...v2.15.0) (2026-11-26)

### Features

- **health:** check the database in /api/health ([#1096](https://github.com/Shamiri-Institute/digitalhub/issues/1096)) ([4ce3fac](https://github.com/Shamiri-Institute/digitalhub/commit/4ce3fac5c3cd664365246ed793621be2a8cb3ecb))
- **survey:** accept only PDF scans for the first version ([#1099](https://github.com/Shamiri-Institute/digitalhub/issues/1099)) ([09c0288](https://github.com/Shamiri-Institute/digitalhub/commit/09c0288b132330c5b7290e5c58b6938d6e24de0a))
- **survey:** notify the pipeline of scans, re-run uploads, show stuck jobs ([#1100](https://github.com/Shamiri-Institute/digitalhub/issues/1100)) ([ceb67c9](https://github.com/Shamiri-Institute/digitalhub/commit/ceb67c93984c6e24ffd3de6af4e3979c62c37344))
- **survey:** review queue for answers a scan left unsure ([#1101](https://github.com/Shamiri-Institute/digitalhub/issues/1101)) ([4dffcab](https://github.com/Shamiri-Institute/digitalhub/commit/4dffcab68c1a9a751ae6423176bb42514e7a4118))
- **survey:** show what happened to each page of a processed scan ([#1103](https://github.com/Shamiri-Institute/digitalhub/issues/1103)) ([a684262](https://github.com/Shamiri-Institute/digitalhub/commit/a6842627d41feec94c22d8deadc22d9031278b94))
- **survey:** signed API for the scan extraction pipeline ([#1094](https://github.com/Shamiri-Institute/digitalhub/issues/1094)) ([2386fe8](https://github.com/Shamiri-Institute/digitalhub/commit/2386fe8e70111f8e068dc9e9561b942aa8acb128))
- **tickets:** let clinical team members raise, receive and reassign tickets ([#1097](https://github.com/Shamiri-Institute/digitalhub/issues/1097)) ([7393f0f](https://github.com/Shamiri-Institute/digitalhub/commit/7393f0f30e6237b7ccb2e33e7aafb524bd1475b1))
- **transcription:** let "*" put every supervisor in the fidelity A/B test ([#1106](https://github.com/Shamiri-Institute/digitalhub/issues/1106)) ([2730fc0](https://github.com/Shamiri-Institute/digitalhub/commit/2730fc028f5ce5eb7a8d2d12acd2c405ed862569))
- **transcription:** run the transcription worker from a Vercel Schedule ([#1107](https://github.com/Shamiri-Institute/digitalhub/issues/1107)) ([7828dbf](https://github.com/Shamiri-Institute/digitalhub/commit/7828dbff9f232c16cda56760ea779dc20273d29e))

## [2.14.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.13.0...v2.14.0) (2026-11-23)

### Features

- **survey:** ingest the scan pipeline's page results ([#1088](https://github.com/Shamiri-Institute/digitalhub/issues/1088)) ([328649b](https://github.com/Shamiri-Institute/digitalhub/commit/328649bdbebb47fbee65f53c80861470c194e899))
- **tickets:** move the ticket view to its own page and let users pick who takes a ticket ([#1085](https://github.com/Shamiri-Institute/digitalhub/issues/1085)) ([ec0676a](https://github.com/Shamiri-Institute/digitalhub/commit/ec0676a1baaf04c5f5b72c77828e7ce5dc79aae8))
- **tickets:** route escalations to admin teams and let admins raise tickets and supervisors reassign ([#1089](https://github.com/Shamiri-Institute/digitalhub/issues/1089)) ([96acff7](https://github.com/Shamiri-Institute/digitalhub/commit/96acff7b26f970693e08bd520598bd5141409f65))

### Bug Fixes

- **db:** read json and jsonb columns back as they were stored ([#1087](https://github.com/Shamiri-Institute/digitalhub/issues/1087)) ([2f186f7](https://github.com/Shamiri-Institute/digitalhub/commit/2f186f714509be102d8266650c12eec4127a268a))
- **hooks:** let pre-push pass when only lockfiles change ([#1091](https://github.com/Shamiri-Institute/digitalhub/issues/1091)) ([f672da4](https://github.com/Shamiri-Institute/digitalhub/commit/f672da4dc7c0fd650a5834534c07dd469a70a8ca))
- **tests:** select form comboboxes by their field label ([#1090](https://github.com/Shamiri-Institute/digitalhub/issues/1090)) ([4007414](https://github.com/Shamiri-Institute/digitalhub/commit/400741484376edfd1d09d11eba3c4424239e37a4))
- **ui:** align colours with the Figma Hub redesign ([#1084](https://github.com/Shamiri-Institute/digitalhub/issues/1084)) ([9686d00](https://github.com/Shamiri-Institute/digitalhub/commit/9686d000d450840525ed184892c54e087f4eac02))
- **ui:** match the Figma type system and elevation ([#1086](https://github.com/Shamiri-Institute/digitalhub/issues/1086)) ([e794440](https://github.com/Shamiri-Institute/digitalhub/commit/e794440d5a80afb72a02fab5210e69e1668f89c6))

## [2.13.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.12.0...v2.13.0) (2026-11-18)

### Features

- **recordings:** rate completed transcripts and write fidelity feedback in the SDH ([#1075](https://github.com/Shamiri-Institute/digitalhub/issues/1075)) ([9eee797](https://github.com/Shamiri-Institute/digitalhub/commit/9eee797026baa15bd9e6d5da10b5d4012634b9a3))
- **tickets:** add in-progress, urgent, reopen, cancel and auto-close ([#1074](https://github.com/Shamiri-Institute/digitalhub/issues/1074)) ([4a1a442](https://github.com/Shamiri-Institute/digitalhub/commit/4a1a4426ffae046916a4d18fc8447400cf6e84f1))

### Bug Fixes

- keep the attendance and group report dialogs open while they save ([#1082](https://github.com/Shamiri-Institute/digitalhub/issues/1082)) ([a9ef9ba](https://github.com/Shamiri-Institute/digitalhub/commit/a9ef9bac670fe1da43e2b85deecf1f221ea6b546))

## [2.12.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.11.1...v2.12.0) (2026-11-16)

### Features

- **survey:** store scanned pages, answers and the fields each version prints ([#1060](https://github.com/Shamiri-Institute/digitalhub/issues/1060)) ([c0a5825](https://github.com/Shamiri-Institute/digitalhub/commit/c0a5825befb0e7eebdd49c26c11cf9cb0bf158d1))

## [2.11.1](https://github.com/Shamiri-Institute/digitalhub/compare/v2.11.0...v2.11.1) (2026-11-10)

### Bug Fixes

- keep the clinical case and triage dialogs open until saved ([#1061](https://github.com/Shamiri-Institute/digitalhub/issues/1061)) ([25932f7](https://github.com/Shamiri-Institute/digitalhub/commit/25932f7422f0b7f505606f7ee2653ed91670440e))
- **profile:** keep fellow profiles view-only and the name read-only ([#1069](https://github.com/Shamiri-Institute/digitalhub/issues/1069)) ([18b57e4](https://github.com/Shamiri-Institute/digitalhub/commit/18b57e444cef7cb5c4178c1bdb89b1577915153e))
- **sc:** scope a supervisor's fellows to the supervisor's hub ([#1068](https://github.com/Shamiri-Institute/digitalhub/issues/1068)) ([58ee005](https://github.com/Shamiri-Institute/digitalhub/commit/58ee005cbfd85239b49a0988bf9128e998dc96af))
- **session:** check the caller's hub when saving session ratings ([#1067](https://github.com/Shamiri-Institute/digitalhub/issues/1067)) ([e2ee780](https://github.com/Shamiri-Institute/digitalhub/commit/e2ee7805579a1fe9cdc12fafdbe9029c63b69a1e))

## [2.11.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.10.1...v2.11.0) (2026-11-09)

### Features

- **admin:** add the Operations admin team ([#1031](https://github.com/Shamiri-Institute/digitalhub/issues/1031)) ([f9e8c9d](https://github.com/Shamiri-Institute/digitalhub/commit/f9e8c9d4e8889d268f167ebaf5dbb0e18a803dee))
- **admin:** move ops users onto the Operations team and payouts into admin ([#1032](https://github.com/Shamiri-Institute/digitalhub/issues/1032)) ([f29ff99](https://github.com/Shamiri-Institute/digitalhub/commit/f29ff99a3bd0e6ee1e1ede8cbbac3b3f86de9f06))

### Bug Fixes

- **a11y:** name the remaining unnamed buttons and strengthen weak focus rings ([#1050](https://github.com/Shamiri-Institute/digitalhub/issues/1050)) ([58488e5](https://github.com/Shamiri-Institute/digitalhub/commit/58488e51f0c8af25736c5e6d4418f4bb68a5614e))
- blank bulk attendance, required case referrer, re-routed triage reviews ([#1051](https://github.com/Shamiri-Institute/digitalhub/issues/1051)) ([8db8d93](https://github.com/Shamiri-Institute/digitalhub/commit/8db8d938d3331d9e5f88cea7dc1579fbaa0bb1ef))
- **charts:** brand-aligned categorical palette (ENG-2692) ([#1058](https://github.com/Shamiri-Institute/digitalhub/issues/1058)) ([b603b63](https://github.com/Shamiri-Institute/digitalhub/commit/b603b636fd13ed7e7c4df963da29bddf67860ac0))
- dialogs stay open mid-write, no referral of terminated cases, triage referrals stay in the session hub ([#1053](https://github.com/Shamiri-Institute/digitalhub/issues/1053)) ([9ebc3fc](https://github.com/Shamiri-Institute/digitalhub/commit/9ebc3fcc3e7e599cb9a809140bc29ae8f9d9e2e3))
- **forms:** show every Zod error inline and announce required fields ([#1047](https://github.com/Shamiri-Institute/digitalhub/issues/1047)) ([7789430](https://github.com/Shamiri-Institute/digitalhub/commit/7789430be560ab0a53cc8640fc80c0e9da37d1a0))
- group report opens after four held sessions, group dialogs stay open mid-write, failed supervisor loads show as failures ([#1054](https://github.com/Shamiri-Institute/digitalhub/issues/1054)) ([55f3b17](https://github.com/Shamiri-Institute/digitalhub/commit/55f3b17acea68935a6d96667552b09fbedf18b17))
- keep a dialog open while its save runs, in DialogContent; guard the session and ticket dialogs ([#1059](https://github.com/Shamiri-Institute/digitalhub/issues/1059)) ([6f3061f](https://github.com/Shamiri-Institute/digitalhub/commit/6f3061f14ad422f99ed3f11ed8911dfeb0184e45))
- keep attendance photos added mid-upload, reopen the group report at its start, keep unarchive open mid-save, label untranscribed recordings ([#1057](https://github.com/Shamiri-Institute/digitalhub/issues/1057)) ([d2ac5d7](https://github.com/Shamiri-Institute/digitalhub/commit/d2ac5d7b20a48a1391b3c969bfbec831e6af95b2))
- **schedule:** open the list on phones and reach calendar chips by keyboard ([#1048](https://github.com/Shamiri-Institute/digitalhub/issues/1048)) ([3ad4ee5](https://github.com/Shamiri-Institute/digitalhub/commit/3ad4ee557d4e19e37e5dbd3b31fc27ca65a0d206))
- schools table names the latest held session; backfill session_type on intervention sessions ([#1055](https://github.com/Shamiri-Institute/digitalhub/issues/1055)) ([abbb84f](https://github.com/Shamiri-Institute/digitalhub/commit/abbb84ff77e1f4c09506dda63a7dced4d83c3ffe))
- serialize fellow dropout with group writes, guard supervisor assignments, record student group transfers ([#1046](https://github.com/Shamiri-Institute/digitalhub/issues/1046)) ([b157da8](https://github.com/Shamiri-Institute/digitalhub/commit/b157da80989405f2f1a9c86c9bdb482160a3178b))
- **ui:** give every platform page one h1 ([#1049](https://github.com/Shamiri-Institute/digitalhub/issues/1049)) ([b418590](https://github.com/Shamiri-Institute/digitalhub/commit/b418590a312c9d17d0cf6808307d08febd2c4f66))
- **ui:** keep the app shell on errors and 404s, reduce overlay motion, return dialog focus ([#1045](https://github.com/Shamiri-Institute/digitalhub/issues/1045)) ([275b4a4](https://github.com/Shamiri-Institute/digitalhub/commit/275b4a4c5e150aea6a7ca921745646143ef9efc6))
- **ui:** one date format in forms, schedule title h2, select respects reduced motion (ENG-2678) ([#1056](https://github.com/Shamiri-Institute/digitalhub/issues/1056)) ([c362ba2](https://github.com/Shamiri-Institute/digitalhub/commit/c362ba2b91894e505565763939c0c8b2951d17e5))

## [2.10.1](https://github.com/Shamiri-Institute/digitalhub/compare/v2.10.0...v2.10.1) (2026-11-07)

### Bug Fixes

- **charts:** draw hub and monitoring charts with tokens and readable labels ([#1044](https://github.com/Shamiri-Institute/digitalhub/issues/1044)) ([a647e4b](https://github.com/Shamiri-Institute/digitalhub/commit/a647e4b6151f60ddd5ae7d423ea23f59762e33ce))
- guard session, triage and ticket state changes on the server ([#1036](https://github.com/Shamiri-Institute/digitalhub/issues/1036)) ([445e2a3](https://github.com/Shamiri-Institute/digitalhub/commit/445e2a351fea179f9402b8b2ae15f0ba96cf2982))
- keep dropped-out fellows off groups and close clinical case and ticket races ([#1037](https://github.com/Shamiri-Institute/digitalhub/issues/1037)) ([3fb6006](https://github.com/Shamiri-Institute/digitalhub/commit/3fb600639ef57b311c7831582424ba379a13b056))
- lock report-page evaluation edits, stop double payout stamps, keep school dropouts on edit ([#1042](https://github.com/Shamiri-Institute/digitalhub/issues/1042)) ([6d2cea7](https://github.com/Shamiri-Institute/digitalhub/commit/6d2cea7d6d4ed1542a07b74733a22f799dc15783))
- **ui:** meet WCAG AA contrast in tokens and add non-colour attendance chip cues ([#1039](https://github.com/Shamiri-Institute/digitalhub/issues/1039)) ([65fa2cb](https://github.com/Shamiri-Institute/digitalhub/commit/65fa2cb8012a3047dfa7eedfbd8575c6ae5196a5))
- **ui:** open row action menus and their dialogs from the keyboard ([#1041](https://github.com/Shamiri-Institute/digitalhub/issues/1041)) ([eb5485d](https://github.com/Shamiri-Institute/digitalhub/commit/eb5485df84e3002d1401a93cfa353616eaf5aa9c))
- **ui:** reach sign-out on phones and by keyboard in the app shell ([#1038](https://github.com/Shamiri-Institute/digitalhub/issues/1038)) ([26cad9a](https://github.com/Shamiri-Institute/digitalhub/commit/26cad9a77dcbfd60de8152626cac266d98ca0159))
- **ui:** size data-table columns to content and fix the pager ([#1040](https://github.com/Shamiri-Institute/digitalhub/issues/1040)) ([2fd4899](https://github.com/Shamiri-Institute/digitalhub/commit/2fd48993448010f5cf3dc94c660c3e5ca6b898e0))

## [2.10.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.9.0...v2.10.0) (2026-11-06)

### Features

- **reporting:** replace the Metabase embed with a native monitoring dashboard\ ([#1035](https://github.com/Shamiri-Institute/digitalhub/issues/1035)) ([83e6376](https://github.com/Shamiri-Institute/digitalhub/commit/83e63764588f0ccafe126f1271fcbe5c60c6423b))
- **survey:** render print run PDFs per school to S3 ([#993](https://github.com/Shamiri-Institute/digitalhub/issues/993)) ([4063e77](https://github.com/Shamiri-Institute/digitalhub/commit/4063e77b4674d30f252862921a70293912e2a35b))
- **survey:** upload scanned questionnaires to S3 ([#1028](https://github.com/Shamiri-Institute/digitalhub/issues/1028)) ([aed20f3](https://github.com/Shamiri-Institute/digitalhub/commit/aed20f34f35d26daffedf6fd586ea56ec0c9969e))

### Bug Fixes

- **admin:** count hub fellow attendance per group, not per complete session (ENG-2622) ([#1029](https://github.com/Shamiri-Institute/digitalhub/issues/1029)) ([f92c0c1](https://github.com/Shamiri-Institute/digitalhub/commit/f92c0c1b356bcdbc431397a130d5af69624401f1))
- **reports:** show each fellow group report under its author ([#1026](https://github.com/Shamiri-Institute/digitalhub/issues/1026)) ([ed36600](https://github.com/Shamiri-Institute/digitalhub/commit/ed36600159316ab3de564643d472a60a1726ebfb))

## [2.9.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.8.0...v2.9.0) (2026-11-02)

### Features

- **clinical:** flag cases of students with more than one open case ([#1025](https://github.com/Shamiri-Institute/digitalhub/issues/1025)) ([56c2508](https://github.com/Shamiri-Institute/digitalhub/commit/56c2508ecacab0c683a39b8d411849cc32b89fc5))
- **clinical:** send each case termination and reopening to the clinical lead for review ([#1024](https://github.com/Shamiri-Institute/digitalhub/issues/1024)) ([e96ae92](https://github.com/Shamiri-Institute/digitalhub/commit/e96ae92ab301f614b7144c49f33c8d4a4c0ebfa0))
- **clinical:** show the source and date of a case's risk level ([#1023](https://github.com/Shamiri-Institute/digitalhub/issues/1023)) ([0e621c8](https://github.com/Shamiri-Institute/digitalhub/commit/0e621c8457992ffed28770fd4121d1910b99bae7))

### Bug Fixes

- **clinical:** enforce the clinical case hierarchy (ENG-2399) ([#957](https://github.com/Shamiri-Institute/digitalhub/issues/957)) ([20798be](https://github.com/Shamiri-Institute/digitalhub/commit/20798bef7d95077ad2044a8c6a50fb8560f35bd7))

## [2.8.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.7.2...v2.8.0) (2026-11-02)

### Features

- **admin:** add a hub page with a schools tab, linked from the hubs list ([#1009](https://github.com/Shamiri-Institute/digitalhub/issues/1009)) ([8d19866](https://github.com/Shamiri-Institute/digitalhub/commit/8d198662dc03bab147ceddc23412bf814e0df7ac))
- **admin:** add the remaining hub tabs and remove the admin-wide pages ([#1016](https://github.com/Shamiri-Institute/digitalhub/issues/1016)) ([ccd7a06](https://github.com/Shamiri-Institute/digitalhub/commit/ccd7a06e62fd436cf84f9899d8f5cfe69cb17903))
- **admin:** let super admins add, archive and restore hub managers from the hub page ([#1020](https://github.com/Shamiri-Institute/digitalhub/issues/1020)) ([70a2b35](https://github.com/Shamiri-Institute/digitalhub/commit/70a2b35a38a3e531f92fffb397310a32c90d9f8a))
- **admin:** move hub editing into a hub settings tab ([#1019](https://github.com/Shamiri-Institute/digitalhub/issues/1019)) ([abfc974](https://github.com/Shamiri-Institute/digitalhub/commit/abfc9747d706d38d8702592ea7ccbf641d67e85d))
- **admin:** show hub counts and session progress on the hubs list ([#1017](https://github.com/Shamiri-Institute/digitalhub/issues/1017)) ([fb4832d](https://github.com/Shamiri-Institute/digitalhub/commit/fb4832d2450e506f5580113ea305760b47996c3c))
- **admin:** show hub stats on the hub page ([#1014](https://github.com/Shamiri-Institute/digitalhub/issues/1014)) ([fb071ba](https://github.com/Shamiri-Institute/digitalhub/commit/fb071ba929099999c6441bd25a9079a97ec8935c))

## [2.7.2](https://github.com/Shamiri-Institute/digitalhub/compare/v2.7.1...v2.7.2) (2026-11-02)

### Bug Fixes

- **clinical:** add an accept step for clinical-lead referrals, and fix form state ([#1018](https://github.com/Shamiri-Institute/digitalhub/issues/1018)) ([f61de2e](https://github.com/Shamiri-Institute/digitalhub/commit/f61de2e00aa4b7d49e5795bbbb5b589b32ea6c9c))

## [2.7.1](https://github.com/Shamiri-Institute/digitalhub/compare/v2.7.0...v2.7.1) (2026-10-31)

## [2.7.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.6.0...v2.7.0) (2026-10-31)

### Features

- **recordings:** transcribe uploaded session recordings in the SDH ([#1011](https://github.com/Shamiri-Institute/digitalhub/issues/1011)) ([f794b35](https://github.com/Shamiri-Institute/digitalhub/commit/f794b35d0f085fa41bf889fb7a76d76a051c9f18))

### Bug Fixes

- follow-ups from the useState audit batch ([#1010](https://github.com/Shamiri-Institute/digitalhub/issues/1010)) ([70b2972](https://github.com/Shamiri-Institute/digitalhub/commit/70b29729e3e14827d68dec3f288ae18f42e8e207))

## [2.6.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.5.0...v2.6.0) (2026-10-30)

### Features

- **data-table:** keep list tables' page and page size in the URL ([#1004](https://github.com/Shamiri-Institute/digitalhub/issues/1004)) ([36fff9e](https://github.com/Shamiri-Institute/digitalhub/commit/36fff9ef58e3ed39ba41cd3184bb44388918bebe))
- **survey:** keep the builder's current page in the URL ([#997](https://github.com/Shamiri-Institute/digitalhub/issues/997)) ([9d2afe3](https://github.com/Shamiri-Institute/digitalhub/commit/9d2afe3a2c4fb465bc3684346f8e56ac3e3b524f))

### Bug Fixes

- **attendance:** show failed loads as failures in student attendance and case notes ([#1002](https://github.com/Shamiri-Institute/digitalhub/issues/1002)) ([8ba1ed5](https://github.com/Shamiri-Institute/digitalhub/commit/8ba1ed54ac2ccc8a537aac8993cce9b2547c225f))
- **clinical:** keep each expanded case row and board with its own case ([#1005](https://github.com/Shamiri-Institute/digitalhub/issues/1005)) ([39121fd](https://github.com/Shamiri-Institute/digitalhub/commit/39121fdbb217b993a9cdfc686e7cbbdea0998968))
- **data-table:** keep the selection and page when the table's data changes ([#999](https://github.com/Shamiri-Institute/digitalhub/issues/999)) ([af25502](https://github.com/Shamiri-Institute/digitalhub/commit/af255022ee27b5afc45a13422706d83a0f44c7a4))
- **evaluations:** enforce the 14-day edit window on the server ([#998](https://github.com/Shamiri-Institute/digitalhub/issues/998)) ([d42f788](https://github.com/Shamiri-Institute/digitalhub/commit/d42f7883c168e2297fb56492151a747419200619))
- **schedule:** keep the table view's selected day and role in the URL ([#995](https://github.com/Shamiri-Institute/digitalhub/issues/995)) ([c0db52b](https://github.com/Shamiri-Institute/digitalhub/commit/c0db52b0e3a870102ef39233e846c35daf6f6a75))
- **schools:** show the selected school from the URL on the hub coordinator page ([#994](https://github.com/Shamiri-Institute/digitalhub/issues/994)) ([d599ec2](https://github.com/Shamiri-Institute/digitalhub/commit/d599ec2a5e9568e35e1a764ac96f078fb72f50ad))
- **students:** pre-fill mark attendance from the student's current row ([#1001](https://github.com/Shamiri-Institute/digitalhub/issues/1001)) ([8739615](https://github.com/Shamiri-Institute/digitalhub/commit/87396150a4ec3b2c39511879f7d87d6a9a2eb469))

## [2.5.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.3.0...v2.5.0) (2026-10-30)

### Features

- **survey:** print runs with serials, questionnaires and page codes ([#987](https://github.com/Shamiri-Institute/digitalhub/issues/987)) ([091ff84](https://github.com/Shamiri-Institute/digitalhub/commit/091ff846aca448c7d3f8fd299d57053bf9ba67bf))

### Bug Fixes

- dialog state bugs from stale selections, copied props and missed resets ([#991](https://github.com/Shamiri-Institute/digitalhub/issues/991)) ([deff455](https://github.com/Shamiri-Institute/digitalhub/commit/deff455b54f20cfe449a531d43278fd7c78812e2))

## [2.4.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.3.0...v2.4.0) (2026-10-30)

### Features

- **survey:** print runs with serials, questionnaires and page codes ([#987](https://github.com/Shamiri-Institute/digitalhub/issues/987)) ([091ff84](https://github.com/Shamiri-Institute/digitalhub/commit/091ff846aca448c7d3f8fd299d57053bf9ba67bf))

### Bug Fixes

- dialog state bugs from stale selections, copied props and missed resets ([#991](https://github.com/Shamiri-Institute/digitalhub/issues/991)) ([deff455](https://github.com/Shamiri-Institute/digitalhub/commit/deff455b54f20cfe449a531d43278fd7c78812e2))

## [2.3.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.6...v2.3.0) (2026-10-28)

### Features

- **survey:** add the form builder for survey versions ([#975](https://github.com/Shamiri-Institute/digitalhub/issues/975)) ([a8f9460](https://github.com/Shamiri-Institute/digitalhub/commit/a8f9460a8b5a05eeec2044a7118d2d2be43a6979))
- **survey:** print layout engine, sample PDF and publish for survey versions ([#981](https://github.com/Shamiri-Institute/digitalhub/issues/981)) ([8cae7b1](https://github.com/Shamiri-Institute/digitalhub/commit/8cae7b194ca48a08997ce9567acaea1f75f068c2))

### Bug Fixes

- **db:** backfill actual dates for the 2023-24 projects (ENG-2558) ([#988](https://github.com/Shamiri-Institute/digitalhub/issues/988)) ([f582591](https://github.com/Shamiri-Institute/digitalhub/commit/f5825916a1a24674cd181a281b20e0dcff5d576d))

## [2.2.6](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.5...v2.2.6) (2026-10-19)

### Bug Fixes

- remove actions from the Supervisor schools table that did nothing. ([#977](https://github.com/Shamiri-Institute/digitalhub/issues/977)) ([3e91bdc](https://github.com/Shamiri-Institute/digitalhub/commit/3e91bdc5756389a9d64a036deebab7494bfcfc81))

## [2.2.5](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.4...v2.2.5) (2026-10-19)

## [2.2.4](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.3...v2.2.4) (2026-10-19)

### Bug Fixes

- **db:** enforce intervention_sessions.hub_id with composite FKs to school and session type ([#976](https://github.com/Shamiri-Institute/digitalhub/issues/976)) ([e776835](https://github.com/Shamiri-Institute/digitalhub/commit/e776835882f2362c20997784ecab072bd502b613))

## [2.2.3](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.2...v2.2.3) (2026-10-19)

### Bug Fixes

- **db:** normalize schools.boarding_day and constrain it ([#974](https://github.com/Shamiri-Institute/digitalhub/issues/974)) ([0771dff](https://github.com/Shamiri-Institute/digitalhub/commit/0771dff51419b97ca08e09a3651d8cdb6957b620))

## [2.2.2](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.1...v2.2.2) (2026-10-19)

## [2.2.1](https://github.com/Shamiri-Institute/digitalhub/compare/v2.2.0...v2.2.1) (2026-10-16)

### Bug Fixes

- **ui:** name untitled dialogs, label the session note, drop ts-expect-error and make two columns searchable ([#969](https://github.com/Shamiri-Institute/digitalhub/issues/969)) ([f343daf](https://github.com/Shamiri-Institute/digitalhub/commit/f343dafd764537e7eece78ad030d2b08cc24fbf1))

## [2.2.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.1.2...v2.2.0) (2026-10-16)

### Features

- **survey:** add surveys with versioned form documents for the Research team ([#954](https://github.com/Shamiri-Institute/digitalhub/issues/954)) ([9624cc8](https://github.com/Shamiri-Institute/digitalhub/commit/9624cc88ebfdda79d98d30cca27b2877c86ee171))

## [2.1.2](https://github.com/Shamiri-Institute/digitalhub/compare/v2.1.1...v2.1.2) (2026-10-15)

### Bug Fixes

- **data:** trim stray spaces from counties and sub-counties ([#964](https://github.com/Shamiri-Institute/digitalhub/issues/964)) ([e8b347a](https://github.com/Shamiri-Institute/digitalhub/commit/e8b347aebb814940d44cc5b00bc13e9c02f8c557))

## [2.1.1](https://github.com/Shamiri-Institute/digitalhub/compare/v2.1.0...v2.1.1) (2026-10-15)

### Bug Fixes

- **students:** number new students from a sequence so visible IDs cannot repeat ([#960](https://github.com/Shamiri-Institute/digitalhub/issues/960)) ([cfe3494](https://github.com/Shamiri-Institute/digitalhub/commit/cfe3494ea6c614062dec2c250071e48a364549b3))
- **supervisors:** complaint types, dead drop-out items, lowercase login emails ([#959](https://github.com/Shamiri-Institute/digitalhub/issues/959)) ([1b54a3e](https://github.com/Shamiri-Institute/digitalhub/commit/1b54a3ef266823382339d44716bda44744abb393))

## [2.1.0](https://github.com/Shamiri-Institute/digitalhub/compare/v2.0.0...v2.1.0) (2026-10-14)

### Features

- **admin:** allow super admins to create and edit hubs ([#942](https://github.com/Shamiri-Institute/digitalhub/issues/942)) ([bacd98e](https://github.com/Shamiri-Institute/digitalhub/commit/bacd98e4ca3ce83ae5d44174c9a7b6f80662b85b))

## [2.0.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.41.3...v2.0.0) (2026-10-13)

### ⚠ BREAKING CHANGES

- **db:** repair implementer_members.identifier after the typeid id rewrite (#948)

### Bug Fixes

- **db:** repair implementer_members.identifier after the typeid id rewrite ([#948](https://github.com/Shamiri-Institute/digitalhub/issues/948)) ([89e10ff](https://github.com/Shamiri-Institute/digitalhub/commit/89e10ff1e9d53f794bf782b0f327eeea2c6c341f))

## [1.41.3](https://github.com/Shamiri-Institute/digitalhub/compare/v1.41.2...v1.41.3) (2026-10-13)

### Bug Fixes

- **assign fellow supervisor:** run the write in the select handler, not an effect ([#946](https://github.com/Shamiri-Institute/digitalhub/issues/946)) ([a5b5943](https://github.com/Shamiri-Institute/digitalhub/commit/a5b5943d02039a1198e799144929e5558e64270e))
- **auth:** scope student attendance, student details and supervisor attendance writes to the caller's hub ([#947](https://github.com/Shamiri-Institute/digitalhub/issues/947)) ([11e3da0](https://github.com/Shamiri-Institute/digitalhub/commit/11e3da0537cb2f5a084ee6cfbbc45058303534bd))

## [1.41.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.41.1...v1.41.2) (2026-10-13)

### Bug Fixes

- **admin:** scope admin pages and project switching to the implementer and active project ([#943](https://github.com/Shamiri-Institute/digitalhub/issues/943)) ([86de8f1](https://github.com/Shamiri-Institute/digitalhub/commit/86de8f1a0d61a57839427088d755b5173df8f343))
- **auth:** keep fellows strictly at hub level, remove fellow borrowing across hubs ([#941](https://github.com/Shamiri-Institute/digitalhub/issues/941)) ([004ac84](https://github.com/Shamiri-Institute/digitalhub/commit/004ac84dd668eebe69066a1cccf425de259eb2b9))
- **auth:** parse ticket input, check ticket party on status reads, narrow clinical form data ([#945](https://github.com/Shamiri-Institute/digitalhub/issues/945)) ([f4ca9df](https://github.com/Shamiri-Institute/digitalhub/commit/f4ca9dffc4336a6dd24d58742853da49ea472536))
- **ops:** scope ops expenses and payouts to the implementer's hubs in the saved project ([#944](https://github.com/Shamiri-Institute/digitalhub/issues/944)) ([7b9fc21](https://github.com/Shamiri-Institute/digitalhub/commit/7b9fc21df664aaae4a960ea6bee9ce5e3f5313cd))

## [1.41.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.41.0...v1.41.1) (2026-10-12)

### Bug Fixes

- **forms:** keep typed input when saved data loads, remove duplicate ratings component and update test structures. ([#940](https://github.com/Shamiri-Institute/digitalhub/issues/940)) ([8e9eccf](https://github.com/Shamiri-Institute/digitalhub/commit/8e9eccf0bc75b62f4459f6e02a4a2ae6139b0167))

## [1.41.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.40.0...v1.41.0) (2026-10-12)

### Features

- **admin:** add implementer super admins and admin teams ([#911](https://github.com/Shamiri-Institute/digitalhub/issues/911)) ([b713875](https://github.com/Shamiri-Institute/digitalhub/commit/b71387509b400c7dfd07358f47f22807ba0b2c7c))

### Bug Fixes

- **admin:** order admin hubs and their schools by name ([#939](https://github.com/Shamiri-Institute/digitalhub/issues/939)) ([41b98af](https://github.com/Shamiri-Institute/digitalhub/commit/41b98af8d1946068c40f4e7092b0c8d2774c6eda))

## [1.40.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.39.3...v1.40.0) (2026-10-09)

### Features

- **auth:** replace next-auth with better-auth ([#926](https://github.com/Shamiri-Institute/digitalhub/issues/926)) ([0cd8607](https://github.com/Shamiri-Institute/digitalhub/commit/0cd86072bef8f5d6cb748dff1dec6b62c83274d2))

### Bug Fixes

- **auth:** log the underlying cause of NextAuth errors ([#927](https://github.com/Shamiri-Institute/digitalhub/issues/927)) ([c4ab3d0](https://github.com/Shamiri-Institute/digitalhub/commit/c4ab3d0b1ac9392d4e9fa255d82b4bedaf29ee5c))

## [1.39.3](https://github.com/Shamiri-Institute/digitalhub/compare/v1.39.2...v1.39.3) (2026-10-08)

### Bug Fixes

- **auth:** redirect to /login on the server instead of calling the browser-only signOut ([#924](https://github.com/Shamiri-Institute/digitalhub/issues/924)) ([1541eb8](https://github.com/Shamiri-Institute/digitalhub/commit/1541eb8f7f62671a912c3e855ae030ba6e3a24b8))

## [1.39.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.39.1...v1.39.2) (2026-10-08)

### Bug Fixes

- **expenses:** remove the always-disabled payout menu from the fellow expenses reports ([#923](https://github.com/Shamiri-Institute/digitalhub/issues/923)) ([cdd7eca](https://github.com/Shamiri-Institute/digitalhub/commit/cdd7eca7a05cb79bcc979c7b13148beb2784f164))
- **schools:** render the school details dialog once for hub coordinators ([#920](https://github.com/Shamiri-Institute/digitalhub/issues/920)) ([48dfbbb](https://github.com/Shamiri-Institute/digitalhub/commit/48dfbbb2f8204dac87d01fc89300e65ec6ba02cd))

## [1.39.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.39.0...v1.39.1) (2026-10-08)

### Bug Fixes

- **schools:** scope school pages to the caller's hubs ([#912](https://github.com/Shamiri-Institute/digitalhub/issues/912)) ([1a1867c](https://github.com/Shamiri-Institute/digitalhub/commit/1a1867cca1004bbd405aa03f0e8635841efd7bc3))

## [1.39.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.7...v1.39.0) (2026-10-08)

### Features

- **ui:** add loading ui for when users are accessing the /schools page ([#910](https://github.com/Shamiri-Institute/digitalhub/issues/910)) ([c8f99f4](https://github.com/Shamiri-Institute/digitalhub/commit/c8f99f422b3d26515f1b39e167c3079762c0b6a7))

## [1.38.7](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.6...v1.38.7) (2026-10-08)

### Bug Fixes

- await returned promises inside try (ENG-2241) ([#896](https://github.com/Shamiri-Institute/digitalhub/issues/896)) ([17a0a7a](https://github.com/Shamiri-Institute/digitalhub/commit/17a0a7a42fb44e571a421fac1de2a66c4ad06715))
- client async handlers: stuck spinners, races and hidden errors (ENG-2244) ([#897](https://github.com/Shamiri-Institute/digitalhub/issues/897)) ([1c545a2](https://github.com/Shamiri-Institute/digitalhub/commit/1c545a2f69d46710d87c7b59b3f745844c87885f))
- let report and clinical loaders throw instead of returning [] ([#898](https://github.com/Shamiri-Institute/digitalhub/issues/898)) ([7ef55d5](https://github.com/Shamiri-Institute/digitalhub/commit/7ef55d57f83c4b0578fa5227710e38e47a039aa6))
- **recordings:** submit to Fidelity in after() so upload and retry respond at once ([#902](https://github.com/Shamiri-Institute/digitalhub/issues/902)) ([c81d9ea](https://github.com/Shamiri-Institute/digitalhub/commit/c81d9ea1babb54b619616a8d8ce62ded16db2238))
- save related writes together and fix bug when updating clinical case information ([#895](https://github.com/Shamiri-Institute/digitalhub/issues/895)) ([34468aa](https://github.com/Shamiri-Institute/digitalhub/commit/34468aac9039184bb461f47822f66226da2c7e44))
- session dialogs read empty SessionsContext defaults outside the schedule ([#904](https://github.com/Shamiri-Institute/digitalhub/issues/904)) ([f5b0b13](https://github.com/Shamiri-Institute/digitalhub/commit/f5b0b13dc057ee59337b65db66eb72f1ef792dcd))

## [1.38.6](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.5...v1.38.6) (2026-10-07)

### Bug Fixes

- **attendance:** stop duplicate fellow and supervisor attendances (ENG-2238) ([#889](https://github.com/Shamiri-Institute/digitalhub/issues/889)) ([9b514d5](https://github.com/Shamiri-Institute/digitalhub/commit/9b514d56ade284cdc9c72a582e5a46b28a3c1b6e))
- **auth:** check session and group scope on writes ([#891](https://github.com/Shamiri-Institute/digitalhub/issues/891)) ([13f147c](https://github.com/Shamiri-Institute/digitalhub/commit/13f147caf95e99a01bcc2cb6d79aef00a7a5bf46))
- **auth:** take action scope from the session ([#890](https://github.com/Shamiri-Institute/digitalhub/issues/890)) ([1344809](https://github.com/Shamiri-Institute/digitalhub/commit/134480940a4bc3766c3eeafcfcf6bbbb3edd30a8))
- **db:** survive dropped pool connections and time out stalled I/O ([#892](https://github.com/Shamiri-Institute/digitalhub/issues/892)) ([51647f4](https://github.com/Shamiri-Institute/digitalhub/commit/51647f45b6d02c0adac80ee831030c2fba4e156b))

## [1.38.5](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.4...v1.38.5) (2026-10-06)

### Bug Fixes

- **auth:** scope triage reads, triage creation and session feedback ([#877](https://github.com/Shamiri-Institute/digitalhub/issues/877)) ([1d01ab3](https://github.com/Shamiri-Institute/digitalhub/commit/1d01ab3615e971e474e38290555e2feb4975ce6a))
- **auth:** take hub, author and referral recipient from the session in report and referral actions ([#879](https://github.com/Shamiri-Institute/digitalhub/issues/879)) ([560db20](https://github.com/Shamiri-Institute/digitalhub/commit/560db20814c937a91845379df3c03fc5cc07489f))
- **clinical:** save cases for existing students with any admission number ([#878](https://github.com/Shamiri-Institute/digitalhub/issues/878)) ([6adbf92](https://github.com/Shamiri-Institute/digitalhub/commit/6adbf92656938e8f447521541180a33d5c001ca0))
- **recordings:** move recording status writes out of the "use server" file ([#880](https://github.com/Shamiri-Institute/digitalhub/issues/880)) ([12c1a6c](https://github.com/Shamiri-Institute/digitalhub/commit/12c1a6c3c8e4038eda3988767dbf2baac2a027c5))
- **reports:** let supervisors edit complaints about the fellows they supervise ([#886](https://github.com/Shamiri-Institute/digitalhub/issues/886)) ([98a6d56](https://github.com/Shamiri-Institute/digitalhub/commit/98a6d56344657abfa8dc30f9cd7234745c36a821))
- **reports:** save supervisor session feedback against the intervention session id ([#881](https://github.com/Shamiri-Institute/digitalhub/issues/881)) ([c9b1a0f](https://github.com/Shamiri-Institute/digitalhub/commit/c9b1a0ff6ce7575418c0565437a18941bc6e3c62))
- session feedback and triage follow-ups, seed session ratings ([#884](https://github.com/Shamiri-Institute/digitalhub/issues/884)) ([5c6fb73](https://github.com/Shamiri-Institute/digitalhub/commit/5c6fb73eef8cdde8dbce7aacc312c9fb007183ee))
- **triage:** store triage events and list supervisors under the session's hub (ENG-2232) ([#882](https://github.com/Shamiri-Institute/digitalhub/issues/882)) ([d2772e2](https://github.com/Shamiri-Institute/digitalhub/commit/d2772e21d8663d3c88e53ff442cb6631e892d7c6))

## [1.38.4](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.3...v1.38.4) (2026-10-05)

### Bug Fixes

- **auth:** check caller and ownership in clinical and supervisor actions ([#869](https://github.com/Shamiri-Institute/digitalhub/issues/869)) ([05649b6](https://github.com/Shamiri-Institute/digitalhub/commit/05649b6361b783c2c4f5878fce4ee3c80d75a0d5))
- **auth:** scope payout, expense and fellow attendance actions to the caller ([#871](https://github.com/Shamiri-Institute/digitalhub/issues/871)) ([f2baa76](https://github.com/Shamiri-Institute/digitalhub/commit/f2baa76fc8ad39bfc77149ba9cecfcf1b0d595e4))
- **auth:** scope student, fellow, session, group and triage writes to the caller's hub ([#872](https://github.com/Shamiri-Institute/digitalhub/issues/872)) ([14a4c8c](https://github.com/Shamiri-Institute/digitalhub/commit/14a4c8c48748105266f74af3dec42673e67794a1))
- standardise the status(es) for the reimbursement_request table ([#873](https://github.com/Shamiri-Institute/digitalhub/issues/873)) ([ccbbf75](https://github.com/Shamiri-Institute/digitalhub/commit/ccbbf75cfe72d93727e4300325b0fa34afbe5785))

## [1.38.3](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.2...v1.38.3) (2026-09-23)

## [1.38.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.1...v1.38.2) (2026-09-23)

## [1.38.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.38.0...v1.38.1) (2026-09-23)

### Bug Fixes

- **db:** index the cascade before rewriting ids (ENG-2164) ([0771fd1](https://github.com/Shamiri-Institute/digitalhub/commit/0771fd11d1bdcfd298bb5321e0a03fe7aac9f5d9))

## [1.38.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.37.0...v1.38.0) (2026-09-23)

### Features

- **bench:** add page benchmark harness and Prisma baseline ([#845](https://github.com/Shamiri-Institute/digitalhub/issues/845)) ([acc4c74](https://github.com/Shamiri-Institute/digitalhub/commit/acc4c74d44297f9fd09a7d63dfe8d61b6109fa07))
- **bench:** dump page bodies and diff two dumps ([#848](https://github.com/Shamiri-Institute/digitalhub/issues/848)) ([b509a8a](https://github.com/Shamiri-Institute/digitalhub/commit/b509a8ab36089d4d5d96fdc3511fd229578c9185))
- **db:** add Drizzle schema, client, enums and schema parity check ([#846](https://github.com/Shamiri-Institute/digitalhub/issues/846)) ([d4867c5](https://github.com/Shamiri-Institute/digitalhub/commit/d4867c5da234efdfbdd5c647a8bdbf2bb9432e6f))
- **db:** cut over migrations and seeding to drizzle-kit, remove prisma ([#855](https://github.com/Shamiri-Institute/digitalhub/issues/855)) ([f2914cd](https://github.com/Shamiri-Institute/digitalhub/commit/f2914cdd6f713fa213185636a08d59aa08f69417))
- **db:** generate prefixed uuidv7 ids instead of uuid v4 ([#860](https://github.com/Shamiri-Institute/digitalhub/issues/860)) ([d2a093f](https://github.com/Shamiri-Institute/digitalhub/commit/d2a093fb5677aec3c4b3d5e18cb59f3afdd6b509))

### Bug Fixes

- **admin:** restore group student counts in fetchImplementerSupervisors ([#849](https://github.com/Shamiri-Institute/digitalhub/issues/849)) ([9543466](https://github.com/Shamiri-Institute/digitalhub/commit/9543466cabffb4b9b6696ca2c91309ec8a5866ff))
- **auth:** fail operations when hub scope is missing for fellows, supervisor and hub coordinators ([#859](https://github.com/Shamiri-Institute/digitalhub/issues/859)) ([0e699f0](https://github.com/Shamiri-Institute/digitalhub/commit/0e699f0e1d139e6e76acb0b3606e24636d99cc59))

## [1.37.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.7...v1.37.0) (2026-09-21)

### Features

- **lint:** require a justification comment on every useEffect ([#836](https://github.com/Shamiri-Institute/digitalhub/issues/836)) ([4138e3e](https://github.com/Shamiri-Institute/digitalhub/commit/4138e3e329f1993744c219c7b346284ad692b926))
- **lint:** require a justification comment on useMemo and useCallback ([#835](https://github.com/Shamiri-Institute/digitalhub/issues/835)) ([1de697c](https://github.com/Shamiri-Institute/digitalhub/commit/1de697cb5be09b18e987b7d2c7b8740ab41c0ae9))

### Bug Fixes

- **attendance:** pick the default session from the date-sorted selectable list ([#833](https://github.com/Shamiri-Institute/digitalhub/issues/833)) ([7906b77](https://github.com/Shamiri-Institute/digitalhub/commit/7906b7784167f0f6c6a72890fec1673ad69450e0))
- **auth:** stop RoleSwitcher effect firing outside development ([#844](https://github.com/Shamiri-Institute/digitalhub/issues/844)) ([3762c34](https://github.com/Shamiri-Institute/digitalhub/commit/3762c34551591bcf18c7b658f380d10fe699f5bb))
- **deps:** replace deprecated recharts, react-day-picker, Sentry and zod APIs ([#842](https://github.com/Shamiri-Institute/digitalhub/issues/842)) ([cd896c5](https://github.com/Shamiri-Institute/digitalhub/commit/cd896c51ea47c7054788595b364294b8372ed480))
- **forms:** wrap async event handlers so a rejection shows a toast ([#839](https://github.com/Shamiri-Institute/digitalhub/issues/839)) ([7390273](https://github.com/Shamiri-Institute/digitalhub/commit/7390273b09e1650a4ebaa198ff094aa52cc7e37d))
- **hooks:** enforce react/set-state-in-effect and the no-unnecessary-use rules ([#834](https://github.com/Shamiri-Institute/digitalhub/issues/834)) ([0f7b865](https://github.com/Shamiri-Institute/digitalhub/commit/0f7b865b0df37b24d7d4f27afcc5ee805076d304))
- **hooks:** promote react/exhaustive-deps to an error ([#837](https://github.com/Shamiri-Institute/digitalhub/issues/837)) ([3aff880](https://github.com/Shamiri-Institute/digitalhub/commit/3aff880e7723f9292bc95e72727b7f9d32463cf3))
- **lint:** enforce additional oxlint correctness rules ([#830](https://github.com/Shamiri-Institute/digitalhub/issues/830)) ([7c779eb](https://github.com/Shamiri-Institute/digitalhub/commit/7c779eb39f415cf2cf8ec7ec3b1727aa4d9cdba0))
- **react:** move components defined during render to module scope ([#840](https://github.com/Shamiri-Institute/digitalhub/issues/840)) ([cea186e](https://github.com/Shamiri-Institute/digitalhub/commit/cea186eb3e728bbb646a1f0b4fb9e7eb01348b7d))
- **schedule:** fall back to the month view when the URL names a mode the role cannot use ([#838](https://github.com/Shamiri-Institute/digitalhub/issues/838)) ([b4a1ef1](https://github.com/Shamiri-Institute/digitalhub/commit/b4a1ef1dfa2842d7d939de1830d5a97abfb9b1f9))
- **sentry:** disable tracing outside production builds ([#843](https://github.com/Shamiri-Institute/digitalhub/issues/843)) ([e4ce691](https://github.com/Shamiri-Institute/digitalhub/commit/e4ce6919c121194fbca19c23cc9ddde07c49378d))

## [1.36.7](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.6...v1.36.7) (2026-09-17)

## [1.36.6](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.5...v1.36.6) (2026-09-17)

## [1.36.5](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.4...v1.36.5) (2026-09-17)

## [1.36.4](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.3...v1.36.4) (2026-09-15)

## [1.36.3](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.2...v1.36.3) (2026-09-11)

### Bug Fixes

- **auth:** stop personnel over-fetch leaking the org roster ([#825](https://github.com/Shamiri-Institute/digitalhub/issues/825)) ([d791ff7](https://github.com/Shamiri-Institute/digitalhub/commit/d791ff743130ef48950da95d47a0a2050f8f68e6))
- fix issue where users could spoof the session and upload files to s3 bucket. Also fixes permissions for s3 operations ([#808](https://github.com/Shamiri-Institute/digitalhub/issues/808)) ([8a36ea3](https://github.com/Shamiri-Institute/digitalhub/commit/8a36ea35a5ff0ae4ad76420c02ee7a72e2923c3a))

## [1.36.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.1...v1.36.2) (2026-09-08)

## [1.36.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.36.0...v1.36.1) (2026-09-07)

### Bug Fixes

- **auth:** keep database access out of the proxy ([#814](https://github.com/Shamiri-Institute/digitalhub/issues/814)) ([e7b6ec6](https://github.com/Shamiri-Institute/digitalhub/commit/e7b6ec62c5d5dc949a80036bd3388a2cbc6c641b))

## [1.36.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.35.4...v1.36.0) (2026-09-07)

### Features

- **auth:** move to use database sessions over JWT membership ([#812](https://github.com/Shamiri-Institute/digitalhub/issues/812)) ([e58f76b](https://github.com/Shamiri-Institute/digitalhub/commit/e58f76bd7ceca2557b55392d6ed63a7b487376bd))
- **seed:** create report records for the empty reporting pages ([#802](https://github.com/Shamiri-Institute/digitalhub/issues/802)) ([4bbc88f](https://github.com/Shamiri-Institute/digitalhub/commit/4bbc88f552152d4178b1e9503b2ea8c52b2d8867))

### Bug Fixes

- **api:** require authenticated session for S3 presigned URL route ([#789](https://github.com/Shamiri-Institute/digitalhub/issues/789)) ([b34f605](https://github.com/Shamiri-Institute/digitalhub/commit/b34f605751fcf804a4cc31a8a47e22208f698fe8))

## [1.35.4](https://github.com/Shamiri-Institute/digitalhub/compare/v1.35.3...v1.35.4) (2026-08-24)

## [1.35.3](https://github.com/Shamiri-Institute/digitalhub/compare/v1.35.2...v1.35.3) (2026-08-14)

## [1.35.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.35.1...v1.35.2) (2026-07-27)

## [1.35.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.35.0...v1.35.1) (2026-07-24)

## [1.35.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.34.2...v1.35.0) (2026-07-21)

### Features

- **migration:** add additional Supervision sessions (sv8, sv9) ([#761](https://github.com/Shamiri-Institute/digitalhub/issues/761)) ([3572eef](https://github.com/Shamiri-Institute/digitalhub/commit/3572eefb824377b7c9bfebf352a05984116f7a4a))

## [1.34.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.34.1...v1.34.2) (2026-07-10)

## [1.34.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.34.0...v1.34.1) (2026-07-08)

### Bug Fixes

- **cleanup:** remove references to deleted shamiridigitalhub-public S3 bucket ([#757](https://github.com/Shamiri-Institute/digitalhub/issues/757)) ([c85056b](https://github.com/Shamiri-Institute/digitalhub/commit/c85056bcda49e0e3166172caa59dda73ccd5d5ed))
- **schools-nav:** hide "Files" tab under schools for fellows ([#758](https://github.com/Shamiri-Institute/digitalhub/issues/758)) ([53f4f57](https://github.com/Shamiri-Institute/digitalhub/commit/53f4f577b6983a895180d22afb66f78bb6a5a770))

## [1.34.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.33.0...v1.34.0) (2026-07-06)

### Features

- **group:** fellow final group report ([#746](https://github.com/Shamiri-Institute/digitalhub/issues/746)) ([75a594f](https://github.com/Shamiri-Institute/digitalhub/commit/75a594f5d6000a0c98709ac2e7f6dcc3540f5608))

## [1.33.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.32.1...v1.33.0) (2026-07-01)

### Features

- **migrations:** seed session names for JSS Program v2 ([#751](https://github.com/Shamiri-Institute/digitalhub/issues/751)) ([4ac81b9](https://github.com/Shamiri-Institute/digitalhub/commit/4ac81b92a7894d32eea6d80170de1ae8ebfcf276))

## [1.33.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.32.1...v1.33.0) (2026-07-01)

### Features

- **migrations:** seed session names for JSS Program v2 ([#751](https://github.com/Shamiri-Institute/digitalhub/issues/751)) ([4ac81b9](https://github.com/Shamiri-Institute/digitalhub/commit/4ac81b92a7894d32eea6d80170de1ae8ebfcf276))

## [1.32.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.32.0...v1.32.1) (2026-06-30)

## [1.32.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.31.0...v1.32.0) (2026-06-29)

### Features

- **sentry:** enable free deploy/release tracking ([#748](https://github.com/Shamiri-Institute/digitalhub/issues/748)) ([7273a17](https://github.com/Shamiri-Institute/digitalhub/commit/7273a177043efc98bc8f4518e3f20ef62b2296b8))

## [1.31.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.30.0...v1.31.0) (2026-06-25)

### Features

- **sc/triage:** allow supervisors to view triage event details ([#747](https://github.com/Shamiri-Institute/digitalhub/issues/747)) ([c2a88e8](https://github.com/Shamiri-Institute/digitalhub/commit/c2a88e828f63d49f7d0c0549f4b4b35e43f68819))

## [1.30.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.29.0...v1.30.0) (2026-06-11)

### Features

- **ai:** add v2 fidelity feedback rendering support ([#727](https://github.com/Shamiri-Institute/digitalhub/issues/727)) ([3c842ca](https://github.com/Shamiri-Institute/digitalhub/commit/3c842ca81d96a260ebd2ddfc1af7cef5b030902e))

## [1.29.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.28.1...v1.29.0) (2026-06-10)

### Features

- **recordings:** add prompt_version column to session_recordings ([#725](https://github.com/Shamiri-Institute/digitalhub/issues/725)) ([344c5cc](https://github.com/Shamiri-Institute/digitalhub/commit/344c5ccc2f31fc0a4648d72dd178f456e700e48a))
- **student-transfer:** implement student move to another school ([#720](https://github.com/Shamiri-Institute/digitalhub/issues/720)) ([21c8d3b](https://github.com/Shamiri-Institute/digitalhub/commit/21c8d3bff48fe68bc899a9d1137c800c0a54bc13))

## [1.28.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.28.0...v1.28.1) (2026-06-05)

### Bug Fixes

- **attendance-uploads:** correct image orientation in attendance PDFs ([#716](https://github.com/Shamiri-Institute/digitalhub/issues/716)) ([e82f72e](https://github.com/Shamiri-Institute/digitalhub/commit/e82f72e07c371b88604a10b4e4634aa0bcd313d9))
- **fellows-datatable:** eliminate cascading renders causing hook lint errors ([#715](https://github.com/Shamiri-Institute/digitalhub/issues/715)) ([9e5cfcc](https://github.com/Shamiri-Institute/digitalhub/commit/9e5cfcc0bfcfeb89bc3697b94f194e0a31a8702f))
- **s3:** prevent ZodError when S3_STUDENT_ATTENDANCE_BUCKET is unset ([#717](https://github.com/Shamiri-Institute/digitalhub/issues/717)) ([94714e2](https://github.com/Shamiri-Institute/digitalhub/commit/94714e2f1a72071cfedee441f8ea6d1bd7f41b7f))

## [1.28.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.27.0...v1.28.0) (2026-05-28)

### Features

- **fellow-dropout:** add group archiving option ([#714](https://github.com/Shamiri-Institute/digitalhub/issues/714)) ([3ba5afb](https://github.com/Shamiri-Institute/digitalhub/commit/3ba5afb79aa04585d123a51fd9b2cf9375ebe77c))
- **speed-insights:** integrate Vercel Speed Insights for performance monitoring ([#713](https://github.com/Shamiri-Institute/digitalhub/issues/713)) ([9309571](https://github.com/Shamiri-Institute/digitalhub/commit/9309571cd237e58f00b08ebebac9f6ffdf140857))

## [1.27.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.26.1...v1.27.0) (2026-05-26)

### Features

- **ai:** enable supervisors to edit session recording details ([#707](https://github.com/Shamiri-Institute/digitalhub/issues/707)) ([bb0314f](https://github.com/Shamiri-Institute/digitalhub/commit/bb0314f5efbf2bb7a7e9b11bafdef71bde68dc83))
- **attendance-upload:** implement attendance sheet upload for fellows ([12afdda](https://github.com/Shamiri-Institute/digitalhub/commit/12afdda64a0a4ef02cd5d42f795cafd6957e936e))

## [1.26.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.26.0...v1.26.1) (2026-05-25)

### Bug Fixes

- **fellows:** implement stable fellow ordering in supervisor SC view ([#709](https://github.com/Shamiri-Institute/digitalhub/issues/709)) ([7e098dc](https://github.com/Shamiri-Institute/digitalhub/commit/7e098dc128897c0eaee72eefa54a0220797c3cd4))

## [1.26.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.25.0...v1.26.0) (2026-05-20)

### Features

- **triage:** triage functionality for key users ([#687](https://github.com/Shamiri-Institute/digitalhub/issues/687)) ([c931e94](https://github.com/Shamiri-Institute/digitalhub/commit/c931e94e56abc1e582e54ca365a35968258ddb57))

### Bug Fixes

- **datatable:** memoize columns and action cells to prevent cascading re-renders ([f29c0e6](https://github.com/Shamiri-Institute/digitalhub/commit/f29c0e6c296a94a96fe9ffd93e20f0290c28744c))

## [1.25.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.24.1...v1.25.0) (2026-05-14)

### Features

- **fellows:** warn when fellow group has no students during attendance marking ([#703](https://github.com/Shamiri-Institute/digitalhub/issues/703)) ([cabad3f](https://github.com/Shamiri-Institute/digitalhub/commit/cabad3fe39678528b98664bb4558d5d7f2110602))

## [1.24.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.24.0...v1.24.1) (2026-05-13)

### Bug Fixes

- **students:** restrict fellows from editing questionnaire type visibility in student info form ([#701](https://github.com/Shamiri-Institute/digitalhub/issues/701)) ([1c80a30](https://github.com/Shamiri-Institute/digitalhub/commit/1c80a307976aaadd00beb9c7d8c8443dbd7cceb9))
- **students:** update admission number field to restrict editing for fellows in student details form ([#702](https://github.com/Shamiri-Institute/digitalhub/issues/702)) ([d4d3564](https://github.com/Shamiri-Institute/digitalhub/commit/d4d356467e348443f7edf1c4067d7033190e20bd))

## [1.24.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.23.1...v1.24.0) (2026-05-12)

### Features

- **migrations:** add session names for Lifeskills Intervention ([#693](https://github.com/Shamiri-Institute/digitalhub/issues/693)) ([c7ec49a](https://github.com/Shamiri-Institute/digitalhub/commit/c7ec49a671f38789a8ebc902d862ac874d645a33))
- **students:** enforce age restrictions (9–35 years) on year of birth fields ([#690](https://github.com/Shamiri-Institute/digitalhub/issues/690)) ([a3d7b29](https://github.com/Shamiri-Institute/digitalhub/commit/a3d7b29b70c01082744fd9964529a625af0d0910))

### Bug Fixes

- **student:** restrict fellows to creating only new student questionnaire types ([#694](https://github.com/Shamiri-Institute/digitalhub/issues/694)) ([a8555b1](https://github.com/Shamiri-Institute/digitalhub/commit/a8555b14b7807e91e97bc66b6f6c19f4908aa072))

## [1.23.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.23.0...v1.23.1) (2026-05-08)

## [1.23.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.22.0...v1.23.0) (2026-05-05)

### Features

- **migrations:** seed session names for 2026_Project_2 across all hubs ([#684](https://github.com/Shamiri-Institute/digitalhub/issues/684)) ([32b1348](https://github.com/Shamiri-Institute/digitalhub/commit/32b1348ed59adfa0d9ca0f12e2b394a2dd061f3d))

## [1.22.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.21.0...v1.22.0) (2026-04-28)

### Features

- **clinical:** allow clinical leads to un-terminate cases ([#675](https://github.com/Shamiri-Institute/digitalhub/issues/675)) ([a54edcc](https://github.com/Shamiri-Institute/digitalhub/commit/a54edcc07121886f84af3c27ff9c98095c27fc41))

## [1.21.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.20.0...v1.21.0) (2026-04-27)

### Features

- **migrations:** add extra supervision session names for all hubs ([#663](https://github.com/Shamiri-Institute/digitalhub/issues/663)) ([7bdbbbf](https://github.com/Shamiri-Institute/digitalhub/commit/7bdbbbf4f85a50e0cff811e126aab68191faf973))

### Bug Fixes

- **admin-students:** show accurate student stats and charts ([#673](https://github.com/Shamiri-Institute/digitalhub/issues/673)) ([3dc6275](https://github.com/Shamiri-Institute/digitalhub/commit/3dc6275f2176a5e42ae9b50b35f74f46a1bd6a50))
- **schedule:** sync list view date range with previous mode ([#676](https://github.com/Shamiri-Institute/digitalhub/issues/676)) ([b829126](https://github.com/Shamiri-Institute/digitalhub/commit/b82912655a9f24ff4784e88d40724201a31abf99))

## [1.20.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.19.0...v1.20.0) (2026-03-25)

### Features

- **security:** add security headers ([#655](https://github.com/Shamiri-Institute/digitalhub/issues/655)) ([c25a3ef](https://github.com/Shamiri-Institute/digitalhub/commit/c25a3ef84384189bfdb27e2232f891e0f320604d))
- **student:** add attendance history column and integrate session history widget in student datatable ([#659](https://github.com/Shamiri-Institute/digitalhub/issues/659)) ([7016e06](https://github.com/Shamiri-Institute/digitalhub/commit/7016e066bed10aa1be8f8bb41decb79041ca6087))

## [1.19.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.18.3...v1.19.0) (2026-03-10)

### Features

- **ai:** add A/B test gating for supervisors in control group ([#637](https://github.com/Shamiri-Institute/digitalhub/issues/637)) ([832a208](https://github.com/Shamiri-Institute/digitalhub/commit/832a208a7ff4f1623bc2f06f82f9618fa05ec157))
- **groups:** add unarchive functionality for intervention groups for HC ([#648](https://github.com/Shamiri-Institute/digitalhub/issues/648)) ([de1d872](https://github.com/Shamiri-Institute/digitalhub/commit/de1d8729e3ea2766d7946c71fd629f0c624a78f4))

### Bug Fixes

- **fellow-evaluation:** correct fellow ID on submit and reset form when dialog opens ([#645](https://github.com/Shamiri-Institute/digitalhub/issues/645)) ([61462b2](https://github.com/Shamiri-Institute/digitalhub/commit/61462b2eae9d1bb0fd44c54d9b31db42768dbaf0))

## [1.18.3](https://github.com/Shamiri-Institute/digitalhub/compare/v1.18.2...v1.18.3) (2026-02-26)

### Bug Fixes

- filter supervisor expenses by active project (ops) ([#642](https://github.com/Shamiri-Institute/digitalhub/issues/642)) ([152b4d4](https://github.com/Shamiri-Institute/digitalhub/commit/152b4d4b2d8266d40ffcedead2fb2e4a244452da))

## [1.18.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.18.1...v1.18.2) (2026-02-25)

### Bug Fixes

- **fellow-reports:** improve student group evaluation fetch ([#641](https://github.com/Shamiri-Institute/digitalhub/issues/641)) ([530189b](https://github.com/Shamiri-Institute/digitalhub/commit/530189b7c6d1e4d1b74deec33be727174d2a1ba1))

## [1.18.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.18.0...v1.18.1) (2026-02-20)

### Bug Fixes

- **admin:** display weekly session report; set view mode; minor styling changes ([#635](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/635)) ([26b7658](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/26b7658bd603711f8b460dc788f561a49cb46c02))
- refresh sessions after canceling and rescheduling ([#634](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/634)) ([8639cf9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/8639cf9bbd1563a2350ce053f6be3f9d106b0a68))

## [1.18.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.17.3...v1.18.0) (2026-02-19)

### Features

- **student:** implement student archiving functionality and update queries to exclude archived students ([#628](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/628)) ([a16b44c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a16b44c273bd3e4a0597e60afd92e3fcb25c231c))

### Bug Fixes

- **admin:** exclude data leads from hub managers list (ENG-1401) ([#631](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/631)) ([75b1384](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/75b1384a7d82f52b01daf644377b34e3486a5325))
- **recordings:** fellow select input height on upload recording form (ENG-1402) ([#632](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/632)) ([c9f94a1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c9f94a1ed5e9acbd377f3dde7e96477d2718d512))
- **sc:** restore missing session actions for supervisors (ENG-1386 + ENG-1390) ([#630](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/630)) ([555a7d0](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/555a7d0b13b50289fa5b1ef1e2e882b7680f2f56))

## [1.17.3](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.17.2...v1.17.3) (2026-02-17)

### Bug Fixes

- **auth:** resolve N+1 queries for session and default project ([#627](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/627)) ([222c39b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/222c39b0fee2eca264b26768f9e2d6ee6831a019))
- **sessions:** refresh sessions when switching projects (ENG-1380) ([#629](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/629)) ([01670c8](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/01670c82a21c62a07488754234cfdce5f13e4179))
- **student:** handle questionnaireType default value ([#623](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/623)) ([cb196d9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/cb196d94c564be41e846a4ebd44dd856f454ef7a))

## [1.17.2](https://github.com/Shamiri-Institute/digitalhub/compare/v1.17.1...v1.17.2) (2026-02-17)

## [1.17.1](https://github.com/Shamiri-Institute/digitalhub/compare/v1.17.0...v1.17.1) (2026-02-17)

## [1.17.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.15.2...v1.17.0) (2026-02-17)

### Features

- **admin:** track current project on database + ENG-1175 ([#619](https://github.com/Shamiri-Institute/digitalhub/issues/619)) ([add2def](https://github.com/Shamiri-Institute/digitalhub/commit/add2def8f856d6f773a4c531a7cbe2e721e8060e))
- **ai:** implement job submissions to fidelity API and asynchronous results handling ([#617](https://github.com/Shamiri-Institute/digitalhub/issues/617)) ([4c78a4c](https://github.com/Shamiri-Institute/digitalhub/commit/4c78a4c846eca21142af06bf7cbfc3e149d036d2))
- fellow triage documentation workflow ([#610](https://github.com/Shamiri-Institute/digitalhub/issues/610)) ([59d1d33](https://github.com/Shamiri-Institute/digitalhub/commit/59d1d33e5ed1d75fc35820232ba69188fd180479))
- **reporting:** add monitoring and evaluation page on hc view ([#615](https://github.com/Shamiri-Institute/digitalhub/issues/615)) ([1195529](https://github.com/Shamiri-Institute/digitalhub/commit/11955296a078a437fb96c0c333658a6bc47c83b0))

### Bug Fixes

- **schedule:** use visible range for calendar session refetch (ENG-1367) ([#622](https://github.com/Shamiri-Institute/digitalhub/issues/622)) ([9228b1e](https://github.com/Shamiri-Institute/digitalhub/commit/9228b1ec217e042e0fc6592a777a33d3066441f1))

## [1.16.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.15.2...v1.16.0) (2026-02-17)

### Features

- **admin:** track current project on database + ENG-1175 ([#619](https://github.com/Shamiri-Institute/digitalhub/issues/619)) ([add2def](https://github.com/Shamiri-Institute/digitalhub/commit/add2def8f856d6f773a4c531a7cbe2e721e8060e))
- **ai:** implement job submissions to fidelity API and asynchronous results handling ([#617](https://github.com/Shamiri-Institute/digitalhub/issues/617)) ([4c78a4c](https://github.com/Shamiri-Institute/digitalhub/commit/4c78a4c846eca21142af06bf7cbfc3e149d036d2))
- fellow triage documentation workflow ([#610](https://github.com/Shamiri-Institute/digitalhub/issues/610)) ([59d1d33](https://github.com/Shamiri-Institute/digitalhub/commit/59d1d33e5ed1d75fc35820232ba69188fd180479))
- **reporting:** add monitoring and evaluation page on hc view ([#615](https://github.com/Shamiri-Institute/digitalhub/issues/615)) ([1195529](https://github.com/Shamiri-Institute/digitalhub/commit/11955296a078a437fb96c0c333658a6bc47c83b0))

## [1.15.2](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.15.1...v1.15.2) (2026-02-11)

### Bug Fixes

- **perf:** remove unnecessary studentAttendances include from currentFellow() ([#613](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/613)) ([500c79d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/500c79d08e06db8cf4ad511519d40153bc3615df))

## [1.15.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.15.0...v1.15.1) (2026-02-10)

## [1.15.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.14.0...v1.15.0) (2026-02-10)

### Features

- **migrations:** seed session names for 2026_Project_1 across all hubs and update session amounts ([#607](https://github.com/Shamiri-Institute/digitalhub/issues/607)) ([969a131](https://github.com/Shamiri-Institute/digitalhub/commit/969a1313f150b0e1ae6cfee2f1c6044acb9db9ed))

### Bug Fixes

- **bug:** forms not having validations and resolve infinite loading on submit ([#608](https://github.com/Shamiri-Institute/digitalhub/issues/608)) ([d1f4ac8](https://github.com/Shamiri-Institute/digitalhub/commit/d1f4ac860bb663321c58f7e57699cf371357fc82))

## [1.14.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.13.0...v1.14.0) (2026-02-05)

### Features

- **calendar:** add captionLayout prop to Calendar component ([#601](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/601)) ([44f609b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/44f609b5ceba535ac44c57cbed537f37068bc870))
- **student:** add questionnaire type field to student table and add student form ([#603](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/603)) ([1a38ed0](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1a38ed04b346750ca081993dfc8e98aa6fa28fd3))

## [1.13.0](https://github.com/Shamiri-Institute/digitalhub/compare/v1.12.0...v1.13.0) (2026-01-27)

### Features

- **ai:** add feedback page ([#596](https://github.com/Shamiri-Institute/digitalhub/issues/596)) ([70f62a3](https://github.com/Shamiri-Institute/digitalhub/commit/70f62a3219da7e07222ce4df7871c7001f6b7992))

### Bug Fixes

- **constants:** update CURRENT_PROJECT_ID ([#599](https://github.com/Shamiri-Institute/digitalhub/issues/599)) ([fba3e65](https://github.com/Shamiri-Institute/digitalhub/commit/fba3e650b56d6f573579d4d69a4e1c1d669ce745))

## [1.12.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.11.3...v1.12.0) (2026-01-25)

### Features

- **api:** add batch PATCH endpoint for session recordings ([#598](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/598)) ([1e23eeb](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1e23eeb73ee6b64e13517e926ca7082faffb1577))

### Bug Fixes

- adding reactmemo to chartarea component ([#595](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/595)) ([1989696](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/19896960f3c37ccb35f3a76de854c6a05db7513f))
- **ci:** skip AWS env validation in CI environment ([#597](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/597)) ([ab1c020](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ab1c0200eb1871ee4ee70f5c9ba8b4935da3690b))

## [1.11.3](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.11.2...v1.11.3) (2026-01-20)

## [1.11.2](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.11.1...v1.11.2) (2026-01-20)

## [1.11.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.11.0...v1.11.1) (2026-01-20)

## [1.11.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.10.0...v1.11.0) (2026-01-19)

### Features

- **api:** add recordings API routes for cron job integration ([#578](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/578)) ([80643a6](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/80643a6611de3bf77255bf97734a41d6a7be3e63))
- **database:** add SessionRecording model for fidelity recordings ([#572](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/572)) ([094b204](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/094b2047ec42cd1fe0d03476f40808fd82e73562))
- **recordings:** add dedicated S3 bucket for session recordings ([#581](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/581)) ([d59eee5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d59eee53bbf8d73e7fd815cdb9a57536aee22d24))
- **recordings:** add retry and feedback components ([#577](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/577)) ([4a275ec](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4a275ec4bd24d7232388d4baf0a928eb091a25cc))
- **recordings:** add upload recording dialog with cascading selects ([#576](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/576)) ([e72d049](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e72d049d4cc345c6764fe873f06ffaecbf901008))
- **recordings:** add validation schemas and S3 utilities ([#574](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/574)) ([7b2b657](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7b2b657639c2088cf5ef2b67e43e484cf97abf77))
- **recordings:** build recordings page and DataTable ([#575](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/575)) ([5d1b233](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5d1b233096eab636c5b9e525b6f4090833468b64))
- **recordings:** implement server actions for session recordings ([#573](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/573)) ([9f39a2b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9f39a2be70e3bf4369e15515e7cdfc5a7f67b10f))

### Bug Fixes

- **s3:** replace next-s3-upload with custom presigned URL implementation ([#582](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/582)) ([3a6c1a5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3a6c1a5fbbad6dfc29dae46c55cf4c07cbd1e230))
- **upload:** add missing imports to the upload record button and view feedback button ([b7e438c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b7e438cd1a42efe137d53b1f9cfc1e3756901055))

## [1.10.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.9.3...v1.10.0) (2026-01-08)

### Features

- **auth:** add email+password login for non-production environments ([#569](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/569)) ([0ec09cc](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0ec09cced94ff7c7ca2fcc59e5d06d6c85560792))

### Bug Fixes

- **lint:** enforce noFloatingPromises biome rule ([#571](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/571)) ([917349e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/917349e2b4b556d1881e8c2b140853c81532d9aa))

## [1.9.3](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.9.2...v1.9.3) (2026-01-08)

### Bug Fixes

- **api:** resolve race condition in students CSV upload route ([#562](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/562)) ([4a82396](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4a8239638235ecf098e352a15594d7bc044fbdbc))
- **lint:** add explicit radix parameter to parseInt calls ([#567](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/567)) ([b12a6c3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b12a6c3b055eab7fa4380427b8c88d2d7f796f40))
- **lint:** enforce noAccumulatingSpread biome rule ([#555](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/555)) ([d44846b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d44846baec2605dafa8fef8789c65d86ef83866e))
- **lint:** enforce noUnusedFunctionParameters biome rule ([#553](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/553)) ([3530692](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/35306926e74224610da2b20b84f9798dea083204))
- **lint:** enforce noUselessFragments biome rule ([#561](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/561)) ([33b4878](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/33b48780ea5f28a206efbdbee505b82a3e3967c2))
- **lint:** enforce noUselessTernary biome rule ([#554](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/554)) ([bcff6fb](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bcff6fb48e19d146482f399030026b9ac0c63ca5))
- **lint:** enforce useDateNow biome rule ([#559](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/559)) ([45521f3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/45521f31d71be016b7777fe57696d9c5d7dd5ce2))
- **lint:** enforce useIterableCallbackReturn biome rule ([#553](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/553)) ([#564](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/564)) ([bb1db44](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bb1db4451ce9377bb7f2e7274b86b2e46ec06398))
- **lint:** enforce useOptionalChain biome rule ([#557](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/557)) ([0d3b3cf](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0d3b3cfb62179e8250a00237c31f1c516c862c2a))
- **lint:** enforce useTemplate biome rule ([#560](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/560)) ([83062b2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/83062b2326255b4bb509857961ae6774e7447939))
- **lint:** remove redundant cookie clearing, rely on NextAuth signOut ([#556](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/556)) ([7f708f2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7f708f2110bc1e361540172e1558086b68a27b6f))
- **lint:** replace findIndex with indexOf for simple equality check ([#568](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/568)) ([14282be](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/14282bee34b6e35399b39dcf463f7d0fca25e41d))

## [1.9.2](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.9.1...v1.9.2) (2026-01-06)

### Bug Fixes

- **lint): enforce noBannedTypes and noExplicitAny biome rules; fix(deps:** update vitest to v4 ([#551](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/551)) ([1d48261](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1d48261d8611d345cf205c6346c7ba3a410068c3))
- **lint:** enforce noGlobalIsNan rule and replace isNaN with Number.i… ([#549](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/549)) ([06cbd98](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/06cbd985a63300d7f4797e3b5fb2388acd0fdb59))
- **lint:** remove all non-null assertion operators (!) for runtime safety ([#548](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/548)) ([c26d0e9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c26d0e9191fae2bca540de190eb31a3c269234f5))

## [1.9.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.9.0...v1.9.1) (2026-01-05)

## [1.9.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.8.0...v1.9.0) (2026-01-05)

### Features

- admin platform ([#530](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/530)) ([04cc50d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/04cc50de838cff906e2babd81dd91c6d1ba1cbd9))

### Bug Fixes

- display role switcher only on DEV; display membership switcher for admins only ([#531](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/531)) ([0c9c3bd](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0c9c3bd3dec78bff179e3b840eeabd98fe2f557a))
- remove usage of the Decimal type ([#537](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/537)) ([c71c1f3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c71c1f3c65b13e5697675bd2f3a52d428d4740d5))

## [1.8.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.7.3...v1.8.0) (2025-09-24)

### Features

- add metabase monitoring and evaluation dashboard into supervisor reporting platform ([#522](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/522)) ([cf74520](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/cf74520ed099c21217499a9dfbe641117147fe7e))

## [1.7.3](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.7.2...v1.7.3) (2025-07-25)

### Bug Fixes

- bug fixes and improvements ([#515](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/515)) ([dcc69ec](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/dcc69ec595dac25cb7462d0fd9c510e171482a84))
- correct disabled state handling in CommandItem component ([#516](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/516)) ([33fc3e3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/33fc3e3d5f6333e6063a54d99c0e9d8f1a93fad2))
- handle undefined and correct equality check ([#512](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/512)) ([88ad70a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/88ad70a6156edf7b7d57d5023c5c93417f09ee9a))

## [1.7.2](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.7.1...v1.7.2) (2025-07-23)

## [1.7.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.7.0...v1.7.1) (2025-07-15)

### Bug Fixes

- issue submitting group evaluations ([#509](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/509)) ([7f561d0](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7f561d0c38fab692ac2a2e712cf246e551e019c1))

## [1.7.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.6.0...v1.7.0) (2025-07-15)

### Features

- allow hub coordinators to edit student admission numbers ([#508](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/508)) ([1c48804](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1c4880486b66f9c628530370f74a72fe893112c5))

## [1.6.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.5.4...v1.6.0) (2025-07-14)

### Features

- allow hcs to edit expected student number ([#506](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/506)) ([84c7404](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/84c74040cca0e2a4a79054de39c4872cfec96bef))

### Bug Fixes

- correct email address in error component and update clinical case treatment plan disabled state ([#502](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/502)) ([ae18455](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ae184559dc55d5940ddd8754a928431e034bfb9f))
- invalid aria role violations in component props ([#503](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/503)) ([70a6cec](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/70a6cec0b3944701364bbccad1e9fcce5029a8a5))

## [1.5.4](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.5.3...v1.5.4) (2025-07-03)

### Bug Fixes

- marking attendance response ([#501](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/501)) ([ae59686](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ae596863b980af668e2a509a842513648d641790))
- remove unecessary fragments from JSX components ([#497](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/497)) ([9ad6d9b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9ad6d9b79a3b080d0578ee8a70c8c45295c9f628))

## [1.5.3](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.5.2...v1.5.3) (2025-07-03)

### Bug Fixes

- use === instead of == and !== instead of == when doing non null/undefined comparisons ([#496](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/496)) ([9dfa350](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9dfa350549afdf28bd78c3659612678db917727b))
- useButtonType accessibility violations across codebase ([#495](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/495)) ([36978c9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/36978c9239c83d75f6c2f0cf3acb3910519e0b25))

## [1.5.2](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.5.1...v1.5.2) (2025-07-03)

## [1.5.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.5.0...v1.5.1) (2025-07-02)

### Bug Fixes

- correct type issue and runtime safety if the clinical lead is not found ([d93e197](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d93e19775a40b0348e55b024f99f5ddc5d9a45d5))
- Replace clickable div with button([#493](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/493)) ([cd1387a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/cd1387ada72bf4c27541e10d68dbf907aee60263))

## [1.5.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.4.0...v1.5.0) (2025-07-01)

### Features

- add more clinical session options and cl view followup notes ([#487](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/487)) ([9773968](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/97739687dad2c7848a69533a0559c72a8c56f953))
- make ors score optional and add more fields on view casenote ([#485](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/485)) ([c1bccc1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c1bccc19180df4078d150e6d5e0442c4f8ed299a))
- update clinical case creation to reflect fellow movement across hubs ([#484](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/484)) ([510136b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/510136ba9be9e2c8bbb04793227bd3ca5e58303b))
- update role for handling case referral ([#486](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/486)) ([beafcc1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/beafcc19a7022c92c8a9829a953fb5ab9c77c78f))

## [1.4.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.3.0...v1.4.0) (2025-06-19)

### Features

- implement clinical team userflow ([#483](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/483)) ([a876a43](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a876a43f79087f33c7dff0563e369a0a2ef34791))

## [1.3.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.2.0...v1.3.0) (2025-06-16)

### Features

- add student headcount to session ratings form ([#482](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/482)) ([681fc13](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/681fc13c7059ad5c4362a242d4c8953d94dfbfdd))

### Bug Fixes

- enhance user existence in users table ([#481](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/481)) ([9647d2a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9647d2a3c93e728ade0653fbdae4e20c26bec775))
- issue preventing creation of group reports ([#480](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/480)) ([a25720f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a25720f1d3b0d3192809f18a60399508bb77a971))

## [1.2.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.1.0...v1.2.0) (2025-06-06)

### Features

- add a group type column to intervention groups ([#474](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/474)) ([9b1e429](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9b1e429af4a5f5e576799b3877e72813714a4715))
- optimise performance of payout generation ([#472](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/472)) ([5ebde59](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5ebde598ff47cb99b08b4129b6b6744b0d105044))
- replace hardcoded gender options with constant ([#473](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/473)) ([c471420](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c471420a533aae9e1a4fc24d023095e66d4cce11))

### Bug Fixes

- 'group_type' column on fetch query ([#477](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/477)) ([e11ae84](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e11ae84956cb04740cb4fc339ce693f710eed8cc))
- marking student attendance before session occurred ([#476](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/476)) ([b2f918a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b2f918a4252638315f60028512cfc2f7d221bbe8))
- update phone number validation to allow optional input in student input ([#475](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/475)) ([93e058e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/93e058e3ab5de687a35be7919bef73b4867164b3))

## [1.1.0](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v1.0.1...v1.1.0) (2025-05-30)

### Features

- create sessionNames for JSS hub 25P1_Hub_11 [#465](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/465) ([#467](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/467)) ([b7009a5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b7009a580ccda25e9b4253dcfbbf8712298dfc4f))
- update payout filter and pagination ([#459](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/459)) ([d853cb0](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d853cb03e3c5f6cfedf605a8e0157714aab9a50f))

### Bug Fixes

- bug fixes ([#460](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/460)) ([7952e0d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7952e0d76703953c76f80ed4431f88a7a9f3f90f))
- issue replacing fellows ([#469](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/469)) ([d6bf080](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d6bf080288e838b9efe1a1211006bfdd0a6f8070))
- refine authorization checks on treatment plan ([#466](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/466)) ([6b6c806](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/6b6c806aa599a2399bfe09ebc4e0d9857edab36e))
- update authorization logic for creating clinical case notes ([#463](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/463)) ([a16f89c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a16f89cea904210b66d1601dce2e6eb72460816d))

## [1.0.1](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.11...v1.0.1) (2025-05-23)

### Bug Fixes

- issue adding students to groups ([#458](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/458)) ([b87d1f5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b87d1f55f9c30f30af20c229ad91ef9cb731102f))

## [0.1.11](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.10...v0.1.11) (2025-05-21)

### Features

- add confirmed by and confirmed at on payouts ([#455](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/455)) ([e84264d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e84264dc03c9ca37e6c2753c2f999b66f805b0fb))
- enhance fellow payout details and attendance loading with project-specific filtering ([#456](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/456)) ([b3e7e64](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b3e7e6447389c0a2b9667b8379576c2bf455005e))

## [0.1.10](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.9...v0.1.10) (2025-05-20)

### Features

- add redirect to login functionality and support contact link in error component ([#453](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/453)) ([16fc4c0](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/16fc4c086d92628aa6fa7c62df4625b6adb03bff))
- uncomment dropdown on clinical cases ([#452](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/452)) ([be76fc4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/be76fc4af534fd663d783589d8f9dd9ab3a9a4f9))

### Bug Fixes

- use school initials for group naming ([#454](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/454)) ([cdd43d3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/cdd43d34e20390aad226434541d01414e4609bbe))

## [0.1.9](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.8...v0.1.9) (2025-05-17)

### Features

- add new presenting issues to clinical diagnosing board ([#448](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/448)) ([78f8d84](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/78f8d84ac608946a0b97c4320e1cd3bc54240dfa))
- clinical lead to view clinical case notes and termination reasons ([#446](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/446)) ([3a75a59](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3a75a593f7e55e190724b0761ac345a25f5a0cb6))

### Bug Fixes

- enhance user creation logic for supervisors and fellows with membership checks ([#449](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/449)) ([f46f24b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f46f24bb88f268448392b949c950e30afb42e7bb))

## [0.1.8](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.6...v0.1.8) (2025-05-15)

### Features

- enhance error handling UI with improved messaging and retry button ([#443](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/443)) ([5dc80bf](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5dc80bfbc1357b683a07087250d43926b486c210))
- update add case ui and action roles to create cases ([#445](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/445)) ([ac2b115](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ac2b11561fd8813b45207efbd78b6eb60d45f4ad))

### Bug Fixes

- hide profile for ops and clinical lead ([#447](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/447)) ([ebe733d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ebe733d22442ecb7e7428a1f06ba6d6c40baedfb))
- issue marking attendance for supervision sessions + ENG-852 ([#444](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/444)) ([57a3e40](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/57a3e40c86b62985afecb27c4c9dcc56be700c41))

## [0.1.7](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.6...v0.1.7) (2025-05-15)

### Features

- enhance error handling UI with improved messaging and retry button ([#443](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/443)) ([5dc80bf](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5dc80bfbc1357b683a07087250d43926b486c210))
- update add case ui and action roles to create cases ([#445](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/445)) ([ac2b115](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ac2b11561fd8813b45207efbd78b6eb60d45f4ad))

### Bug Fixes

- hide profile for ops and clinical lead ([#447](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/447)) ([ebe733d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ebe733d22442ecb7e7428a1f06ba6d6c40baedfb))
- issue marking attendance for supervision sessions + ENG-852 ([#444](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/444)) ([57a3e40](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/57a3e40c86b62985afecb27c4c9dcc56be700c41))

## [0.1.6](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.5...v0.1.6) (2025-05-14)

### Bug Fixes

- set sessions occurred default value to false ([#442](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/442)) ([acbf178](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/acbf1788ec4f4423cd6b6210e73e8dc467706853))

## [0.1.5](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.4...v0.1.5) (2025-05-13)

### Features

- implement membership validation on login ([#440](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/440)) ([62eeeaa](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/62eeeaa75413f7d18e0a50b10492055ccfecd1c6))
- seed hub session names ([#441](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/441)) ([fd34142](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/fd341421b3913ad2140aada2c653157e01a98ccd))

### Bug Fixes

- hc training issues and bugs ([#439](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/439)) ([1a382d9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1a382d963abb0f9892ed0e0c15856e7afee522cf))
- minor fixes (hc) ([#437](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/437)) ([097b6af](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/097b6afd65334082388294a87f1f74d2d03f8629))
- redirect issue on login ([5392de4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5392de4272d97c8c1a38935ab5a42b321bea349d))

## [0.1.4](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.3...v0.1.4) (2025-05-08)

### Features

- add follow up case toggle and view case notes ([#435](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/435)) ([cce69ad](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/cce69adea2019446b6b3d9632d8db8e8f7b07765))
- add school functionality ([#436](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/436)) ([68113d5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/68113d5f6e32dab713bb494ca248cf764278259b))
- cleanup depreciated files ([#433](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/433)) ([3eff72d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3eff72d4f1eadb97b379f2bd5bb4392343a70e80))
- fellows expenses syncing on all users ([#426](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/426)) ([9307807](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/930780761148b5b80b0f60cccc2b3d6b3da67845))
- manually trigger payouts and view payouts on relevant users ([#430](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/430)) ([dd99cbb](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/dd99cbb93cdce2f13f377dda6d200379277fb162))

### Bug Fixes

- creating sessions for venue locations ([#424](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/424)) ([7f18d0e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7f18d0e362a9ab76021fa9145610643ed6cbf140))
- marking session occurrence ([#434](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/434)) ([1160da1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1160da12f9deea8b669d5e3255bf6b4fa5b92815))

## [0.1.3](https://github.com/Shamiri-Institute/digitalhub-frontend/compare/v0.1.2...v0.1.3) (2025-04-29)

### Features

- add sentry feedback tool to the SDH ([#427](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/427)) ([3f897de](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3f897de37a9740b8c4a95eca24e9fe845a39be85))
- clinical lead students tab ([#419](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/419)) ([38f3030](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/38f3030bd143c8139d294e81b6dbf2fc1ce08758))
- enhance fellow submission process with user creation ([#425](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/425)) ([bf4052a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bf4052a2bd06802e645b7a1f5fe7173125479d20))
- enhance supervisor creation process with user creation functionality ([#422](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/422)) ([7314f0e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7314f0e9badc65ff021055a06c46a7503688a431))

### Bug Fixes

- remove sentry initialization from instrumentation-client.ts ([#429](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/429)) ([d4ebdb0](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d4ebdb0b3e2936e64c10ae400d05e97835d7dbfa))
- session_date column type to include timezone ([#423](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/423)) ([0a1dfc8](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0a1dfc87f1ce75608f68376422633a153900efaa))

## 0.1.2 (2025-04-23)

### ⚠ BREAKING CHANGES

- **releases:** implement versioning strategy for the SDH codebase (#420)
- upgrade prisma to v6 (#400)

- **releases:** implement versioning strategy for the SDH codebase ([#420](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/420)) ([7cbb16e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7cbb16e3474d7822898724c9fc97000342e2db41))
- upgrade prisma to v6 ([#400](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/400)) ([671800b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/671800b889a2e201ce6d2b94a7e654e3e0515876))

### Features

- student information form in clinical case view and update info ([#368](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/368)) ([0361e89](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0361e891c39364dbcd5700ac2aeebac22b536e0e))
- **.eslintrc.json, package.json, prettier.config.js:** add Prettier and its plugins for code formatting ([00abee2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/00abee2ebb175343893a92a7fdfc670e584c763b))
- add batch upload fellows csv to the /hc/fellows tab ([#201](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/201)) ([bf90944](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bf9094434f8fecb444d8e869d870c48933d5b51a))
- add case notes and case termination form for clinical cases ([#366](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/366)) ([06048b4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/06048b400e4b48dc7b5ae2874c7df0c3ef5ffc06))
- add clinical case referral functionality ([#349](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/349)) ([9cf7e29](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9cf7e2912c3ca9de9526e8f788587f1b5661dde1))
- add clinical cases tab for page ([#338](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/338)) ([a56775e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a56775e65103cc5d95a5e2535209bc9eefca7db2))
- add clinical cases ui columns and components ([#339](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/339)) ([2c046ff](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/2c046fff2834b46ec1ba4ed2b7236be852b1cce3))
- add clinical follow-up treatment plan functionality ([#358](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/358)) ([1b14685](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1b14685a545613adc0d05c6d6c6c8693ab41b9cb))
- add fellow Mpesa Number field to Fellow cards ([#149](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/149)) ([d67214f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d67214f6d4b6287052af153f90d7771a1c6e4db7))
- add fellow payout statements and special session approval request tables ([#200](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/200)) ([9deabf9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9deabf95715619e39922b982d50ceb05c8d621c3))
- add fellow tab graphs on hc ([#202](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/202)) ([3e7481b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3e7481bfffa1417fa540bd9919a85ad132df85e0))
- add fellows table in the sc/fellows route ([#181](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/181)) ([6bee98c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/6bee98c6c8a281bf912536b9ccf092cbb16bbd2e))
- Add file uploader for schools CSV ([#243](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/243)) ([236322a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/236322a982cb56fe03bbbb140962025e9f1e44af))
- Add fixture data for users with account details ([e24cd63](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e24cd6345d1df2997c44f4af09193666a73487f0))
- add global search to datatable ([#257](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/257)) ([88682e4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/88682e45ef819097626f417cf426a77c3806a381))
- add groups page ([#241](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/241)) ([ec5dda3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ec5dda37ef15b0a3a0b7a9268486db5f1c82ccb1))
- add sc workflow layout and add "new fellow" button ([#178](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/178)) ([f85d0ae](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f85d0ae7d5da618c67c0419408ef406321a0e780))
- Add schema and action for submitting weekly team meeting report ([b63d556](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b63d5565c5aa7f5086ea56f86fcb7ca0474e1fec))
- add school_documents and fellow_documents tables ([#206](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/206)) ([d5d9b3c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d5d9b3c2f7ef1828bdbecdf30cb9cb50b577522f))
- Add SessionName model and relation to InterventionSession ([#183](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/183)) ([d505de2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d505de250ae3edbc6971a83fae0f28231e076c59))
- add student reporting notes ([#208](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/208)) ([bcdaaf7](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bcdaaf7aea706899df7be3f65d5f58532be0482c))
- add student's contact number to form ([#194](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/194)) ([4c92817](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4c92817e231ea85b00c8812ef964e1e883a6f092))
- add supervisor upload template(downloadable) and update upload functionality to reflect the new rows ([#269](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/269)) ([79d28b2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/79d28b2f412fe2681cc539356ca4f3028133df9b))
- add support for clinical team new members ([#145](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/145)) ([6e781c9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/6e781c95400c7a2e777c8f50106ec75f412a00d2))
- add user account to seed script ([#322](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/322)) ([553d85f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/553d85f6ad85e3f440b3f9976c8979b1e410330a))
- add view all clinical cases page by clinical lead ([#397](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/397)) ([3ad8691](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3ad86918309d9ca6f7f5582728bd02bd609b1a89))
- add-charts-to-supervisor-flow-hc-flow ([#196](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/196)) ([2a93b4f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/2a93b4fe489a06d7b452a694eba19f168e74c2df))
- add-ops-top-level-navigation-and-refactor-layout ([#382](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/382)) ([aff6ac9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/aff6ac97e3a1d554ae529122179662929209a7bb))
- allow role switching on testing environment ([#370](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/370)) ([1c8c45d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1c8c45d07590f34bf9589ec4c0995d84bdaa417f))
- allow supervisors to add weekly fellow evaluations ([#187](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/187)) ([0c98998](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0c98998753c1d39d1f8de9bc4fafebfef164e4af))
- allow supervisors to drop out fellows ([#195](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/195)) ([1cc0902](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1cc0902dcd26f4fae8776ac0b5d7fefa2c960aed))
- allow supervisors to view students in group from the fellows table ([#222](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/222)) ([3f03c10](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3f03c10dfa2bd72d324b5526937d8a026477f07b))
- allow supervisors to view the list of schools in the hub ([#228](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/228)) ([fca49b4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/fca49b4a8b18fa94d69112276ddf80ffaecc5e38))
- **api:** add error tracking and logging in payouts route ([0e31a2c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0e31a2c46bc063bbabdd86b74e4bc2d24f3d5561))
- **app.ts:** add session validation and redirection logic to improve user experience and security ([e1ebace](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e1ebaceef29188c93ccaa4903b52ec7784aa812c))
- archive group ([#249](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/249)) ([d32d5b2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d32d5b25296ce98b170827fea4292103b00ba6e8))
- clinical lead fellows tab ([#416](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/416)) ([3ce87e1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3ce87e1830ce18fab25496fea15b44fd743674e2))
- clinical-lead supervisors tab ([#414](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/414)) ([4a216cd](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4a216cdf752ae42a6367dfe5e125f66312a3bc15))
- create clinical_lead role ([#377](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/377)) ([5f307fe](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5f307fe93c55ef0a4ecbbc61debc03873a0eab59))
- create fellow implementer role + setup routes ([#360](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/360)) ([4b2fc13](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4b2fc1365192ac324b10ca8ef72d1b72791cc8aa))
- create group ([#251](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/251)) ([b740ffb](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b740ffbcd5b8fc802b0678cf3ad6aea1f9c5688e))
- create ops role ([#379](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/379)) ([28c4caa](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/28c4caa2b818b950a92c716ef24ea47895947116))
- create payouts on marking attendance ([#315](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/315)) ([fb3cfb2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/fb3cfb2a86491221e68bc7afff72dabd43c5f333))
- create sessions for venue locations ([#311](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/311)) ([429538f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/429538f1e045b42bdbdcd65462223e8071267996))
- Create table for weekly team meeting reports ([58c8f00](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/58c8f005bdb9a0c1783db17e8f1097bf7a3fb13d))
- **dashboard:** add SessionSchedule component to display session details ([bf3efcc](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bf3efcc6bccab5b1a6b8d1bb78be3885048da862))
- **demographics.tsx:** refactor strokeDasharray for cleaner code and better readability ([667319b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/667319b7066d09b5a6577d506db59b88ac3127c1))
- display a school's students ([#346](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/346)) ([0b11a3a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0b11a3ae908ffa6b57519047e1a5e0a1b61b0d7b))
- display fellows under a school ([#336](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/336)) ([7656c95](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7656c9508e14f83bcdb54071a78609e969af55fd))
- display groups and files under a school | ENG-619 ([#348](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/348)) ([2161eea](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/2161eea4b179a4d3d3cb3a363c988c5b1401aaf5))
- display school sessions ([#345](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/345)) ([3f31aa6](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3f31aa61902e4212c9fc8293bc5aaf3c9eb866a1))
- **dropout-dialog.tsx:** add fellow's name to dropout dialog for better context ([4a59810](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4a59810e311ffe0e26ec06e766da6c81d4bda46c))
- **dropout-dialog.tsx:** replace inviteUserToOrganization with dropoutFellowWithReason to allow dropping out a fellow with a reason ([ad971e9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ad971e92b353453619f6307c7e3725ac0d8164f8))
- edit fellow profile ([#378](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/378)) ([1ea591c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1ea591ce9502bb6d9cf74cd9320d9acb71c412b5))
- eng-521-consult-clinical-expert ([#350](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/350)) ([e1ca169](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e1ca16955f8501e6e61e6595476b9783e6d53a83))
- enhance clinical case attendance tracking and session marking functionality ([#385](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/385)) ([846dbdc](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/846dbdcb81b21227aa93cca99550ad71d097246b))
- enhance hub coordinator seeding ([#399](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/399)) ([71c0898](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/71c0898f3615f746b10ba9f62a591a850c4768e5))
- fellow drop out ([#278](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/278)) ([4b0c32b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4b0c32b866e3a2446a638873839d08645c2b29f6))
- fellow module mobile responsiveness ([#380](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/380)) ([1bd2c6c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1bd2c6c6fdf70b8b5d16680cda926474de2dafbe))
- fellow portal page ([#375](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/375)) ([2eec9a6](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/2eec9a68d8f85999a0cc1f90ecab9015502b5215))
- **fellow-attendance-dot.tsx:** add unscheduled session handling in tooltip ([9302eda](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9302eda6560d6617bc1185451b8d54abcc8fbf0c))
- **fellow-attendance-table.tsx:** add empty state message for no sessions attended to improve user experience ([e13be4c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e13be4c0bb91c85c34d0c93e4b00ad87382b81a4))
- fellow-complaints-report-tab ([#334](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/334)) ([f051a11](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f051a11e8980a7857ab9578fc2c70136279a17e2))
- **fellow-creation-dialog.tsx:** add gender selection field to fellow creation form for better user data collection ([66825bf](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/66825bfc9340e74cea19cff8c5c4a53f756f3725))
- **fellow-creation-dialog.tsx:** replace Dialog with Sheet for better UI experience ([49a5528](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/49a552873189e42c48d53e08f70b899cfb87d41f))
- **fellow-modify-dialog.tsx:** add defaultValues to useForm for pre-populating form fields ([8a13b0d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/8a13b0d096b6ddcb1c70b0697ae809fb4f43d768))
- flag case and add new case features ([#357](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/357)) ([bc29090](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bc290906b08bd5bbae026340fcb5d47d4b83b299))
- generate valid kenyan phone numbers(seed) ([#371](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/371)) ([375cdf4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/375cdf46dc7ed7a2fc6109f96fc92a9f76ca30bc))
- get session reports and notes and format to view on table ([#320](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/320)) ([114684a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/114684a95685ab5905b88724ecff6e2b78e59a80))
- hc should be able to drop undo dropping a student ([#209](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/209)) ([594d544](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/594d544fde4e0a6ed63b40d10afef3bdf0253672))
- hc should be able to edit a fellows information ([#188](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/188)) ([e0a720a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e0a720adf8b12f4d5d8f216b7e3ce60355160b82))
- hc should be able to edit a students information ([#193](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/193)) ([6543c1d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/6543c1d89ba4e7e43f21b4eae67640529e832a0e))
- hc should be able to mark student attendances ([#204](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/204)) ([5216129](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5216129638ef39e946775755ca32ceb3f49d5882))
- hc should be able to replace group leader ([#247](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/247)) ([9e913b7](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9e913b7caa225add869a8f7a56fa013004834770))
- hc should be able to transfer a student on creation ([#223](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/223)) ([51e8a96](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/51e8a96014917fa28a2f4e49a27ee3e6712e7fe3))
- hc should be able to view a fellows weekly evaluations ([#230](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/230)) ([f24d48f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f24d48f13b0cca2b0ab0918a2f3cfc93854b54e7))
- hc should be able to view school report submission status ([#248](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/248)) ([722bf96](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/722bf96b6aa5669e4230eb9518a08536dab8604a))
- hc should be able to view session weekly report ([#253](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/253)) ([bfa3c85](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bfa3c85da581b18e29789386cb4c2a774a7a9b36))
- hc should be able to view student attendance history ([#205](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/205)) ([0a70ead](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0a70ead0a2d2a52b544d40c1e060d344e915911c))
- hc should be able to view student group evaluations ([#245](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/245)) ([f74272e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f74272e357d8170e65fc0f71d03e3d0fbd0a4e96))
- hc should be able to view students in group ([#244](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/244)) ([e224b7b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e224b7b030ae347448a11a86e1bd9bc270effb2e))
- hc should be able to view students' group transfer trails ([#211](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/211)) ([732d7f1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/732d7f1dd61e5227a13fb32f0165f395d1a5e038))
- hc should be able to view the main fellows' data-table ([#186](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/186)) ([0084b0c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0084b0c9d56e3e3d74a1f6071af7805fa4d5664d))
- hc should be able to view upcoming sessions on the schools datatable ([#189](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/189)) ([0b11a09](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/0b11a09570bdb85aa3a02ddfd187cb7aff7d3c17))
- **homepage:** extract Header component to common.tsx for reusability ([4889588](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4889588647e4a69bf3ecaab9587aa3939d1e9845))
- implement client side table pagination ([#237](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/237)) ([c539078](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c5390782439905786c294fdc0a9b9e01e7d0095a))
- Implement dynamic school feedback loading for HC and SC ([#323](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/323)) ([f275c7d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f275c7d50c2c28016ef1868dd005561133dc4308))
- implement edit profile for users ([#374](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/374)) ([29787c4](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/29787c47753798835765035317665bdce09981df))
- implement the students page and graphs under sc/students route ([#227](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/227)) ([5da568c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/5da568cca983d93eebabca3cfa3537854d1f0ab3))
- mark attendance from school/supervisor ([#267](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/267)) ([c41f155](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c41f1555e56631e23d81f127171bd76957748a74))
- mark fellow attendance ([#306](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/306)) ([50c88b5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/50c88b5a28d24228be6e92e6cbf11fdffe9ee1ed))
- mark session occurrence; ENG-535 ([#296](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/296)) ([dcb6542](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/dcb6542ea16b1ad9b052f21ed0b53ced9f7fe7c8))
- mark student attendance ([#325](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/325)) ([c8ddbe2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c8ddbe20317f6dc24a5956c40fcd9baf6f4894d4))
- mark student attendance + mark in bulk ([#369](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/369)) ([1fa4d90](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1fa4d90b4e3e2e279d8c806ab49d391f66b02448))
- **migrations:** add visible_id column to hubs table for better identification ([ee8c339](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ee8c339e4fe6aba5f07b389f415cb8105c8c2357))
- ops reporting-expenses tab ([#383](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/383)) ([169b97b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/169b97bfc0088adff5295739f5b94f9edfd9c4a4))
- **page.tsx:** add RescheduleDialog component to allow rescheduling of sessions ([62b35ef](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/62b35ef1da424e277e2e55088c4508eba09a2b6a))
- **page.tsx:** add role-based view rendering in HomePage for better user experience ([9d60ca1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9d60ca1732a6ab9988c44a27a19d45257b5a9b24))
- **page.tsx:** add students to fellow query to display student data ([9154811](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/9154811f03e20498695ee15090dcf85dbaaa0439))
- payment_reconciliation_carried_forward ([#156](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/156)) ([1678cd2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1678cd2cf1ca5a3528034643366c02f7a9c45552))
- **prisma:** add assignedSchoolId field to Supervisor model and create foreign key relationship with School model ([e572b1c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e572b1c0185a6d87806a9adc9cd706ddd4ed81d4))
- **prisma:** add PayoutReconciliation model and migration ([01b191f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/01b191f5e8ed82d2ab5b9272a1166fcfb4cf2ded))
- **prisma:** update Student model and related migrations to improve data structure ([c186564](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c1865646a7507604a8775a9b2d092f6467477e2a))
- **README.md:** add GitHub Actions status badge for Preview DB workflow to provide quick visual feedback on the status of the latest build ([7c2e234](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7c2e23431e7e0410009eefd0ad41deab214f9dbe))
- recap: moving icons from layout-icons to icons.tsx ([#410](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/410)) ([a31ef35](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a31ef352ce939e5a927f7741cc2eee9512b99738))
- refactor fellow actions for supervisor + ENG-507 ([#341](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/341)) ([2072083](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/207208304c9df88ef2f75096b7c754053a634842))
- refactor schedule module for supervisor role ([#295](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/295)) ([4625334](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/46253343778db5e76d33d1740db2021369a9ae93))
- refer cases to clinical lead ([#417](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/417)) ([140ffa2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/140ffa23bc9436f5d3289b1bf82d743bfb8309b3))
- replace fellow ([#239](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/239)) ([1bbe299](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1bbe2992846381f393219e38e97e859ab75652ac))
- report-fellow-weekly-evaluation HC and SC ([#324](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/324)) ([1babde8](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1babde81048db566d6f7da0a230957b72b0b91de))
- reporting fellows tab table and menu actions ([#229](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/229)) ([131e34c](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/131e34ce841ad2fb23ee86a94c625e44b3847315)), closes [#236](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/236) [#242](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/242) [#240](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/240)
- **route.ts:** import format function from date-fns to format dates ([d5569aa](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d5569aa6d8a6355d6d29f60a8d6421239081c011))
- **schema.prisma:** add optional principalName and principalPhone fields to School model to store principal's contact details ([405989a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/405989a91883e5bc8ebf0322e48f9863cc04b5ef))
- schools page for fellows + ENG-598 + ENG-597 + ENG-592 + ENG-591 + ENG-590 ([#373](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/373)) ([7a507b2](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7a507b2cdfbafd7fa745ea2a7b7b001c882f7624))
- **schools/page.tsx:** refactor FellowCard to filter attendances by school id ([6f7d7fa](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/6f7d7fae02a7604afc913efee6979def62590379))
- **schools:** add fellow creation dialog to school page for adding new fellows ([f5ae4cc](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f5ae4cc5888e6051e5cebe8d08310da13313d3cb))
- **seed.ts:** implement dynamic table truncation in seed script ([34b4278](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/34b42786d792c6f160f23986152e1df7fdb2caee))
- **seed:** Add supervisors and user roles, link fellows to supervisors ([716f70f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/716f70fd3d13c1243a48b9def4008f890eb8d71b))
- students tab - HC ([#185](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/185)) ([d6dee41](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d6dee41b0aaabc31c177a82e379c3134fba80f09))
- **students:** add functionality to modify student data ([b29aaf9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b29aaf9c935b7610e0b974ba1bb684cda50a3d3b))
- **students:** add StudentAttendanceDot component for better code organization ([f79e691](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f79e6918235d930c154b714133324a46815fa1b4))
- submit baseline endpoint details ([#376](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/376)) ([e5c26e1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e5c26e1529adc5dc1ef1cfc50e466cdcd0617f1d))
- submit weekly session report ([#331](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/331)) ([bc4fb53](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/bc4fb53243cd5c32f23f148bc60db1af04d4f480))
- update background color of school report card when occurrence is not happening for easy visibility ([6db0ede](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/6db0ede7005e0123eef5adbe2f8728904026a8b5))
- update clinical screening filter dates ([05f187e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/05f187e3b04c728e897f99fe7cb221fa2b7318aa))
- Update to Next 14 ([#22](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/22)) ([b5ea8b3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b5ea8b3abad5d06b3ce935b371e72366f08a6120))
- updates to fellow expenses ([f21449a](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f21449aa9ad3d6edcb5aaa6c32ac925a17533b79))
- upload supervisors on the supervisor tab HC flow ([#197](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/197)) ([d508141](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/d508141a32c5dd8f70655516f82e4b135452f7d3))
- view complaints ([#252](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/252)) ([c3b96df](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c3b96dfe61e3172d2fde03da218c1c720deb2255))
- view fellow information ([#238](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/238)) ([183e5de](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/183e5dece8dc10dc4da70c31d71b74126bb6dfeb))

### Bug Fixes

- add fellowId and supervisorId when adding students ([#246](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/246)) ([1078b15](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1078b1597b800e718410265eec662e273f1bbaae))
- console warnings on sc/fellows table ([#234](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/234)) ([3e5b26e](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3e5b26e3c75a2d7273108cdd4b0cca33cc52d613)), closes [#232](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/232)
- disable group evaluation action from school/fellows ([#286](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/286)) ([3e14448](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/3e14448648987123f2625033c404bb49e4d3540e))
- drop school implementer table ([#328](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/328)) ([aa298c5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/aa298c58df4a9ab0244770cb860bdaaa1f59c9f6))
- ensure the layout logic does not penalize any route starting with sc for supervisors ([c04f540](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c04f54026265301ae57f9bdc13441bb7e815bab0))
- ensure user emails are unique(seed file) ([#367](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/367)) ([688b183](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/688b1830e8efd7e3612113b1dff4f78912939f50))
- **fellow-substitution-dialog.tsx:** add schoolId as a dependency in useEffect to ensure fellow attendances are initialized whenever schoolId changes ([7eba640](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/7eba640ed404981e0cd784be30ab3433c17181d2))
- filter supervisors by implementer ([575e3a1](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/575e3a1d08fccaf5f94650d1f02b090164d45b70))
- Fixes ENG-451, ENG-456 and ENG-453 ([#279](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/279)) ([1150cdd](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1150cdd450b10384c007c6b10805a9417db6f5e2))
- incorrect dirty form checker ([ffc0edb](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ffc0edbd015bc0c35454be26deddf75e43b2fc87))
- issue on testing and training deployments ([#394](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/394)) ([56982a8](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/56982a8f6ca2d1f8c20347371fb602dc9190d2a7))
- link user to implementer member ([#333](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/333)) ([f08d48d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/f08d48df3c5a1424dfd9a96b67a51af76d05a6f0))
- mark supervisor attendances ([#266](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/266)) ([ee930ee](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ee930ee92f79ef9d3d1b6da0fa17d6e85b51ce24))
- marking fellow attendance on sc/schools + ENG-735 + ENG-722 ([#396](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/396)) ([e94460f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/e94460f251be99371eed7db4e8af2ddbbdb71cf5))
- missing CURRENT_PROJECT_ID in marking student attendance ([#365](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/365)) ([0620980](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/06209807d9927619b6fb47e44d16dce34cafcd35))
- navigation tab not showing default navigation on load ([#305](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/305)) ([b5a3707](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/b5a37079e32b52a3796f3edb7dec4b12c3fe2c7f))
- profile switcher ([1552a1b](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1552a1b0a5d18ed57405946d9aa603a60198e96c))
- **refund-form.tsx:** add null checks to prevent potential crashes when fetching schools by hubId ([c5ef4c3](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/c5ef4c3dfd253ededba5f29ed986874c4da71a52))
- **refund-form.tsx:** correct error message for school field from 'Please enter the receipt url.' to 'Please select a school.' to provide accurate validation feedback ([a1835d6](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a1835d6adac3ce2d8a3b0dbe87294e04c399033a))
- remove duration input from create and reschedule session ([#263](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/263)) ([07582e5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/07582e5d3fc7c126a817f325d2651085a79d7cc4))
- report submission values for the schools table ([#283](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/283)) ([124ad8d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/124ad8d5c6e84ceafe0a5bb5f61e9fdcf90c23c1))
- restrict session occurrence marking to supervisors assigned + ENG-743 ([#395](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/395)) ([2f3839d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/2f3839d7a00334bfa5f03dc2bad79ccb8608b2ee))
- **route.ts:** remove hardcoded email addresses and use defined variables for better maintainability ([fa116d6](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/fa116d6bbb849a3ffebfd612a18ac61dadd75fdf))
- **route.ts:** uncomment user object spread in sessionUser to ensure user data is included in the session ([4a63ea5](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/4a63ea570c67c4f0c34de3a5d4e1e5734dfd84b8))
- **seed:** fix improper role assignment during seeding ([#337](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/337)) ([5616988](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/561698824746bd501afd281396dd6ee6f202b805))
- show accurate hub stats ([#255](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/255)) ([5340086](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/534008670a97f8e7466a50917f111124adb83f26))
- styling on dev-personnel-switcher.tsx ([#232](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/232)) ([1e23a6f](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1e23a6f52603f70ed48756b707c305a646371534))
- supervisor attendances not showing ([#285](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/285)) ([ea76fb8](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/ea76fb82733a1281556e746407d06dbf800acf2a))
- title on month view on schedule calendar ([#254](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/254)) ([92cd029](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/92cd02999f2fdfe86b3ce4beb90a5500f9c4b8b3))
- update fellow dropout reasons ([#289](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/289)) ([75062b9](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/75062b9921d34e4e672b13e90a090655887136fc))
- update supervisor dropout reasons ([#288](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/288)) ([aa57c88](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/aa57c88734c4d64b23b1c9b0e68d69d116ba9f55))
- update the spacing between table actions and table and minor cleanup on the sc/fellows page ([#225](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/225)) ([1a7440d](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/1a7440d088dd0b88cb8d6c1f1a70acda7f5dc447))
- validation on create session form; styling ([#256](https://github.com/Shamiri-Institute/digitalhub-frontend/issues/256)) ([a98d4c6](https://github.com/Shamiri-Institute/digitalhub-frontend/commit/a98d4c6e855b1ae7857a699d7529f11df4a3b5e1))
