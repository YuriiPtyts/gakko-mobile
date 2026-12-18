# Code guide

![GAKKO data flow](architecture.svg)

## Screens

| File in `src/app` | What it does |
| --- | --- |
| `_layout.tsx` | Loads fonts, language and session state, then opens the navigation stack. |
| `(tabs)/_layout.tsx` | Builds the five main tabs and the account shortcut. |
| `(tabs)/index.tsx` | Renders six Home panels. Latest marks come from the dashboard, separately from grade history. |
| `(tabs)/timetable.tsx` | Selects a day and shows that day's lessons from the chosen week. |
| `components/StudentSchedule.tsx` | Groups classes by day and opens details. Native searches use teacher (2) or group (3) IDs from the current session. Web imports one week of JSON. |
| `(tabs)/grades.tsx` | Searches, sorts and expands grade records without sending searches to PJATK. |
| `(tabs)/announcements.tsx` | Filters notices and expands text and verified links. |
| `(tabs)/services.tsx` | Searches the catalogue by section or destination in either language. |
| `service/[id].tsx` | Keeps the back button and title above the scrolling list. Opens a reader, guide or document. |
| `settings.tsx` | Changes language and controls the native session. |

## Data and interface

| Module under `src` | Responsibility |
| --- | --- |
| `session/UniversitySession.tsx`, `SessionLifecycle.ts`, `scripts.ts` | The university handles sign-in. The session tracks cancellations and confirms sign-out. |
| `portal/policy.ts` | Restricts the sign-in view to trusted university domains. |
| `data/ReadOnlyClient.ts` | Sends only named GET requests, matches each reply to a pending request and validates its shape. |
| `data/models.ts`, `services.ts`, `serviceReads.ts` | Define records, navigation destinations and fixed read paths. |
| `data/parsePortalDocument.ts`, `parseWeeklyTimetable.ts`, `parseService.ts` | Turn portal HTML, calendar JSON and service responses into display fields. |
| `data/parserSource.generated.ts` | Generated parser code for the native WebView. Regenerate with `npm run generate:parser`. |
| `state/GakkoProvider.tsx` | Holds native results in memory, refreshes visited tabs and clears them when the session ends. |
| `state/GakkoProvider.web.tsx`, `data/localFile.ts` | Replace live requests with a user-selected file parsed in a detached document or as JSON. |
| `data/safariArchive.ts` | Checks the main page URL, type and size in an iPhone Web Archive, then passes just the HTML to the local reader. |
| `components/UniversityLogin.web.tsx` | Opens the matching official GAKKO page in a separate tab, without forwarding a referrer or reading the session. |
| `data/weekDates.ts`, `scheduleDate.ts`, `nextClass.ts`, `freshness.ts`, `state/useClock.ts` | Handle Warsaw dates, stale data and class timing. |
| `data/listSearch.ts`, `gradeSort.ts`, `browserLinks.ts` | Match accented text, order grades and filter announcement URLs. |
| `components/AcademicUI.tsx`, `Controls.tsx`, `SearchField.tsx`, `theme.ts` | Share layouts, accessible actions, typography and colors across screens. |
| `components/ServiceReader.tsx`, `CampusGuide.tsx`, `data/regulations.json` | Present records, local guidance and a public Polish regulations snapshot. |
| `components/NextClass.tsx`, `BrowserLink*`, `LanguagePicker*` | Show upcoming classes, confirm external notices and select a language. |
| `i18n/` | Translates interface strings and saves only `en` or `pl`. |

## Build and verification

`app.json` and `eas.json` configure Expo and signed builds. `public/` supplies the web manifest, icons, response headers and service worker registration. `scripts/web-build.cjs` adds installation metadata and generates an offline cache from exported files only. `wrangler.jsonc` routes Cloudflare requests to `dist/`; `scripts/preview.cjs` previews that directory locally.

`tests/` uses synthetic inputs. `scripts/check-compiled-transport.cjs` also runs the Metro-compiled request modules for both phone platforms. `scripts/graph.mjs` renders the Mermaid source to SVG locally using Pele.

`.eas/build/unsigned-ios.yml` runs Expo prebuild and CocoaPods in the cloud. `scripts/package-ios.sh` compiles the iPhone app in Release mode and packages it for personal signing. The IPA contains no signing keys or student accounts.
