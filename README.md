# GAKKO Companion

Unofficial **native React Native / Expo** reader for PJATK. Dashboard, timetable, grades and announcements are React Native screens, not pages displayed inside a browser.

## How it works

![Native GAKKO reads and local web imports feed the same screens](docs/architecture.svg)

Rendered with [Pele](https://pele.run/) from [architecture.mmd](docs/architecture.mmd). Run `npm run graph` to rebuild it. [Short code guide](docs/code-guide.md).

## Cloudflare web app

[Open the installed-web-app version](https://gakko-companion.gakko-mobile.workers.dev/) · [Share the QR code](public/share.png)

**Edux → Course list:** Tap a course for Materials and Tests. The native app discovers available modules from the course menu. The web version reads a saved course list, then a matching saved module page. File downloads and completed-attempt results open in the university browser session, which may require a separate sign-in. Test starts and submissions are excluded.

**Sign in with PJATK** opens an official GAKKO page in a separate tab. Sign in and sign out there. The university does not share the authenticated dashboard with the Cloudflare origin. No account connection is inferred from opening a tab. For live automatic reads, use the native app.

Use Node 22.22.2 or newer in the 22.x series and `npm ci`. Run `npm run build:web` then `node scripts/preview.cjs` to preview at `http://127.0.0.1:8789`. For a permanent HTTPS address run `npx wrangler@4.173.1 login` and `npm run deploy:web` in this folder. This deploys only the exported static files to Cloudflare Workers. In Safari, open the resulting URL → Share → Add to Home Screen → Open as Web App.

**Web is a local reader.** The installed app caches its interface, fonts, public guides and regulations. It cannot inherit PJATK cookies or sign in. For HTML views, use Safari → Share → Options → Web Archive → Done → Save to Files on the corresponding GAKKO page, then **Open saved file** in the matching tab. Standalone HTML also works. The reader accepts binary `.webarchive` files up to 20 MB, with up to 2 MB of main-page HTML, and checks the GAKKO origin and section. Week expects a nonempty Attendance JSON array from one week; API services require the corresponding JSON response. A desktop browser may be needed to obtain JSON. Each view holds its own copy until cleared, unmounted or reloaded. Clearing the view does not delete the original file. Share the QR code, never the saved pages. For live data use the native app.

## Personal iPhone testing

The EAS `sideload` profile builds an **unsigned ARM64 device IPA**, not a simulator app or a TestFlight submission. Run `npx eas-cli@latest build --platform ios --profile sideload` from a linked Expo account. The custom job generates the iOS workspace, installs pods, compiles Release, checks the embedded bundle and architecture, and archives `Payload/*.app`. Download the artifact after a successful build.

An unsigned IPA is not directly installable from Safari. For personal testing, connect and trust the iPhone on your Mac, open Sideloadly, choose the device, drop in the IPA, and sign locally with your own Apple ID. Enable Developer Mode and trust the developer profile in iPhone Settings if prompted. Free personal signing normally expires after seven days. Each tester must use their own signing account. No Apple password, signing certificate or provisioning profile belongs in this project.

## Run

```sh
nvm use
npm ci
npx expo start --go --lan --port 8082
```

Use a matching Expo Go version. On physical iPhones, Expo CLI and Expo Go must be signed into the same Expo account (`npx expo login --browser`). The Expo account is separate from the PJATK account. Keep the phone on the Mac's Wi-Fi. Reload Expo Go after replacing the previous wrapper.

For standalone builds, use the existing `eas.json` profiles, your own Expo project configuration and signing credentials. No build, commit, push or store publication is performed automatically.

## Native screens

- **Dashboard:** next class, today's schedule, Latest marks, tasks, tests with campus deadlines, Academic Career Office job offers/news and general EDUx notices. All six panels come from `/dashboard`; Latest marks can be empty even when grade history is populated. Missing or unrecognized panels are distinguished from confirmed empty lists.
- **Plan zajęć:** native Monday–Sunday calendar from **GAKKO → My classes → Calendar**, with previous/next week, day selection, rooms/groups, start/end times and next-class summary. Uses the existing GAKKO session; no separate timetable login is needed. Attendance marks are not changed.
- **Attendance:** open **Timetable → Attendance** or **Services → My classes → Attendance**. Search by code or subject, collapse groups by class type, or switch between cards and a compact list. Upcoming meetings exclude past sessions even when unmarked. The displayed percentage is (marked − absent − excused) / marked, not a pass/fail decision. Tap **Meeting history** in the native app for dated marks. **Assessment rules** lists the first 25 classes and opens published rules on demand. The native app only requests details for IDs from the corresponding signed-in list.
- **Web attendance:** open [My classes](https://gakko.pjwstk.edu.pl/attendance/my-attendance), choose **Classes**, expand the groups in card view, then save as a Safari Web Archive or HTML. Import it in **Attendance**. Only visible cards are included. Save **Assessment rules** separately for its table. JSON imports also support the semester list, a single class history or published rules.
- **Oceny:** a virtualized grade list with accent-insensitive course/code/lecturer search, semester filters, reset filters, expandable details and GAKKO/newest/oldest/course sorting. Unknown dates remain visible at the end of date sorts. No invented GPA or inferred pass/fail status.
- **Ogłoszenia:** search titles, authors and full announcement text, then expand and select readable text inline. Real HTTPS links/attachment URLs in the announcement become explicit browser handoffs with a visible destination host. Native handoffs require confirmation. Unsafe schemes, credential-bearing/auth-action URLs and placeholder links are excluded. No attachment download or credentials are transferred by the app; the browser may need its own sign-in. Pagination is not implemented. Both searches work locally, without uploading queries.
- **Konto i prywatność:** session status and university sign-out.
- **Services / More:** all 18 sidebar sections are searchable in English/Polish. Native readers cover EDUx courses, personal data (inline portrait, student numbers and visible fields), unmasked contacts, study history and groups, curriculum, results, balances/charges/payments, invoice parties, obligations, petitions (up to 10 pages per list), petition instructions and rules, appointment offices and current visits, pending surveys, internship progress and restrictions, diploma lists, helpdesk categories and issues. The four-page Polish distance-learning regulations are a text snapshot of `/docs/regulamin_dla_studentw_wmtko.pdf` from 15 December 2026.
- **Saved pages on web:** appointment history, exchange announcements, applications and student card requirements can be read from rendered HTML or a Safari archive. Only records visible on the saved page are available. An empty JavaScript shell cannot be imported. These pages have no native GET reader.
- **Motion:** tab transitions, timetable changes, grade details and petition instructions follow the system Reduce Motion setting.
- **Guides:** BonsAI opens a local guide search, and Student card explains activation, renewal and physical cards. These do not connect to live chat, show ID status or activate an ID. Sources: [PJATK student information](https://pja.edu.pl/dla-studenta/) and [PJATK GAKKO guide](https://bss.pja.edu.pl/en/docs/students/gakko/).
- **My class schedule:** open Services → My class schedule to browse your week, search for a teacher or student group, and expand a class for its location and group. The web app accepts a saved JSON response for one week. The university’s 3D room map is unavailable.
- **Unavailable:** software, email, Suggester, recruitment and the general timetable. Some readers (including surveys, appointments and diploma lists) were verified live only with empty results. No forms, chat, test launches, payment actions or submissions.

**English / Polski:** choose the interface language in **Account & privacy → Language**. The saved choice takes precedence over the runtime locale (Polish for `pl`, English otherwise). Only `en` or `pl` is stored locally, using Expo SQLite key-value storage on native and localStorage in the web preview. If storage fails, the interface still switches and reports that the choice is session-only. Dates use the chosen language and Warsaw time. University records, passwords and session tokens are never saved in this preference store, translated or changed. SDK 58's Expo Go includes the default SQLite module; custom native configurations require a development build.

Styling follows the inspected GAKKO page: Poppins, pale `#F2F3F8` background, white panels with 4px corners and red accents. Native navigation, legible mobile text, touch targets, pull-to-refresh, search and inline details replace desktop interactions. Small red labels/buttons use a slightly darker red for contrast.

The main academic tabs revalidate visited resources on resume after a minute or a Warsaw date change, with cached-data warnings on refresh failure. Service records load on demand, support manual refresh, and are discarded when the reader unmounts or the session ends.

## Requests and authentication

The main tabs use these verified operations:

| Resource | Verified GET route |
| --- | --- |
| Today's schedule | `/dashboard` |
| Grade history | `/deanery/grades-history` |
| General announcements | `/edux/general-announcements` |
| Weekly calendar | `/apiv2/api/attendance/student/week?weekStartDate=YYYY-MM-DD` (validated Monday only) |
| My class schedule | `/apiv2/api/student-schedule/week`, `/targets` and `/browse/week` under the same prefix. Browsing requires a teacher or group returned by a search in this session. |

`ReadOnlyClient` also allows the fixed GET operations in `src/data/serviceReads.ts`. Results reports use numeric registration IDs from the same session's registration list. HTML is parsed as inert documents. The bridge validates the returned rows and strips unrelated fields. No arbitrary URL, method or form is exposed to screens.

**Transport trade-off:** to work in Expo Go without extracting HttpOnly cookies or registering an unauthorized OAuth client, an isolated WebView owns the university session and executes the allowlisted GET requests. It is visible only during sign-in. Native screens receive structured records, never entire documents, passwords, session cookies or tokens. This is native UI with a session-bound WebView transport, **not direct native HTTP authentication**. A future native transport requires a supported university authentication route or an appropriately tested native cookie adapter/development build.

University sign-in and explicit sign-out (`/Account/Logout`) are the authentication exceptions to the read-only content policy. Account changes and session expiry clear in-memory academic records and reject pending requests. Remote sign-out is confirmed by a read-only session check; offline/failed logout is reported as unconfirmed, not successful. Every app launch requires an explicit sign-in tap, so a retained cookie after an interrupted logout never restores private data automatically. Closing sign-in cancels the attempt. WebView owns university cookies; the app does not persist academic records or collect analytics.

`npm run web` starts the web reader in development. Use the exported build for installation and offline support. No fake grades or timetable entries are bundled into app screens.

## Verification

```sh
npm run verify
npx expo-doctor
npx expo export --platform ios --platform android
```

Tests use synthetic documents/JSON matching the inspected contracts, and exercise the real parsing/serialized request path with a controlled HTTP seam. Live read-only checks against the user's signed-in desktop session confirmed all four resources, including the empty-day dashboard and 14 weekly lessons; no private responses were saved in the repository or GitHub issues.

The HTML parser, its explicit `src/data/browserLinks.ts` URL-policy helper, `parseService.ts` and `parseWeeklyTimetable.ts` are compiled into `parserSource.generated.ts` at development time. After editing any of them, run `npm run generate:parser`; `npm test` checks source freshness. No other runtime imports may enter generated parsers. Do **not** copy parser code with `Function.toString()`: Hermes may return a `[bytecode]` placeholder instead of executable source.

With Metro running, `npm run test:compiled` checks actual iOS- and Android-targeted request modules for all four resources, session expiry and the empty-day regression. `npm run test:compiled-ios` checks iOS only. For a different port, set `METRO_URL` (for example `METRO_URL=http://127.0.0.1:8083 npm run test:compiled`). These checks run in Node/JSDOM, not Hermes or a physical phone, and do not replace device verification. Development error messages include a non-sensitive diagnostic code, never account records, response bodies, cookies or tokens.

**Not verified:** end-to-end session restoration/sign-in/MFA/sign-out on physical iOS/Android, and native process/background behavior. A successful desktop parser check is not proof of device authentication. Do not share passwords, cookies or authenticated request dumps when reporting a problem.

The dependency audit currently reports three moderate findings in Expo's transitive build/fingerprinting chain (`minimatch` → `@expo/fingerprint` → `expo`). npm's forced fix would downgrade Expo across major versions and has not been applied. Recheck upstream fixes before distribution.

## Structure

- `src/app/(tabs)/`: native read-only screens.
- `src/data/`: typed records, inert HTML parsing and the fixed read-only client.
- `src/session/`: isolated university authentication/request host; no portal content as app UI.
- `src/state/GakkoProvider.tsx`: session lifecycle and in-memory records.
- `docs/plans/native-read-only.md`: accepted scope and current limitations.

Not affiliated with PJATK. Check university policies, branding permission and store requirements before distributing the app.
