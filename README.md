# GAKKO Companion

Unofficial **native React Native / Expo** reader for PJATK. Dashboard, timetable, grades and announcements are React Native screens, not pages displayed inside a browser.

## Run

```sh
nvm use
npm ci
npx expo start --go --lan --port 8082
```

Use a matching Expo Go version. On physical iPhones, Expo CLI and Expo Go must be signed into the same Expo account (`npx expo login --browser`). The Expo account is separate from the PJATK account. Keep the phone on the Mac's Wi-Fi. Reload Expo Go after replacing the previous wrapper.

For standalone builds, use the existing `eas.json` profiles, your own Expo project configuration and signing credentials. No build, commit, push or store publication is performed automatically.

## Native screens

- **Dashboard:** next class with a countdown and the university's location/details, today's classes, a grade preview and general EDUx announcement titles. Start-only times never imply a class end or an ongoing class. Unknown/stale schedules do not produce a guessed next class.
- **Plan zajęć:** native Monday–Sunday calendar from **GAKKO → My classes → Calendar**, with previous/next week, day selection, rooms/groups, start/end times and next-class summary. Uses the existing GAKKO session; no separate timetable login is needed. Attendance marks are not changed.
- **Oceny:** a virtualized grade list with accent-insensitive course/code/lecturer search, semester filters, reset filters, expandable details and GAKKO/newest/oldest/course sorting. Unknown dates remain visible at the end of date sorts. No invented GPA or inferred pass/fail status.
- **Ogłoszenia:** search titles, authors and full announcement text, then expand and select readable text inline. Real HTTPS links/attachment URLs in the announcement become explicit browser handoffs with a visible destination host. Native handoffs require confirmation. Unsafe schemes, credential-bearing/auth-action URLs and placeholder links are excluded. No attachment download or credentials are transferred by the app; the browser may need its own sign-in. Pagination is not implemented. Both searches work locally, without uploading queries.
- **Konto i prywatność:** session status and university sign-out.
- **Services / More:** all 18 top-level sections in the supplied GAKKO sidebar, grouped and searchable in English/Polish. Implemented views open natively; other services show verified official destinations and explicit external-browser handoffs. This is a directory, not 18 claimed native implementations. No submission/create actions are performed by the app. A service's separate sign-in or availability is outside the app's control.

**English / Polski:** choose the interface language in **Account & privacy → Language**. The saved choice takes precedence over the runtime locale (Polish for `pl`, English otherwise). Only `en` or `pl` is stored locally, using Expo SQLite key-value storage on native and localStorage in the web preview. If storage fails, the interface still switches and reports that the choice is session-only. Dates use the chosen language and Warsaw time. University records, passwords and session tokens are never saved in this preference store, translated or changed. SDK 58's Expo Go includes the default SQLite module; custom native configurations require a development build.

Styling follows the inspected GAKKO page: Poppins, pale `#F2F3F8` background, white panels with 4px corners and red accents. Native navigation, legible mobile text, touch targets, pull-to-refresh, search and inline details replace desktop interactions. Small red labels/buttons use a slightly darker red for contrast.

Each content screen also has a **Refresh** button, so refreshing does not require a pull gesture. Returning to the app revalidates previously loaded resources older than a minute (or from a previous Warsaw date), skipping requests already in progress. Failed refreshes keep the last successful read with an explicit warning; older update labels include the date.

## Requests and authentication

Read-only inspection verified three server-rendered HTML views and one attendance-calendar JSON operation:

| Resource | Verified GET route |
| --- | --- |
| Today's schedule | `/dashboard` |
| Grade history | `/deanery/grades-history` |
| General announcements | `/edux/general-announcements` |
| Weekly calendar | `/apiv2/api/attendance/student/week?weekStartDate=YYYY-MM-DD` (validated Monday only) |

`ReadOnlyClient` exposes only these four named operations, not arbitrary URLs, methods, scripts or forms. HTML is parsed as **inert documents**; weekly JSON has a strict bounded contract with response dates tied to the requested week. Changed markup/schema reports an error instead of silently showing an empty list. The real empty-dashboard message “Plan zajęć na dziś jest pusty” is recognised as a legitimate empty day. No test, assignment, application, payment, attendance mark or university record is submitted or changed.

**Transport trade-off:** to work in Expo Go without extracting HttpOnly cookies or registering an unauthorized OAuth client, an isolated WebView owns the university session and executes the allowlisted GET requests. It is visible only during sign-in. Native screens receive structured records, never entire documents, passwords, session cookies or tokens. This is native UI with a session-bound WebView transport, **not direct native HTTP authentication**. A future native transport requires a supported university authentication route or an appropriately tested native cookie adapter/development build.

University sign-in and explicit sign-out (`/Account/Logout`) are the authentication exceptions to the read-only content policy. Account changes and session expiry clear in-memory academic records and reject pending requests. Remote sign-out is confirmed by a read-only session check; offline/failed logout is reported as unconfirmed, not successful. Every app launch requires an explicit sign-in tap, so a retained cookie after an interrupted logout never restores private data automatically. Closing sign-in cancels the attempt. WebView owns university cookies; the app does not persist academic records or collect analytics.

`npm run web` renders the native layouts on the web, with an explicit sign-in limitation. Browser GAKKO sessions cannot be imported into the mobile app or this web preview. No fake grades or timetable entries are bundled into normal app screens.

## Verification

```sh
npm run verify
npx expo-doctor
npx expo export --platform ios --platform android
```

Tests use synthetic documents/JSON matching the inspected contracts, and exercise the real parsing/serialized request path with a controlled HTTP seam. Live read-only checks against the user's signed-in desktop session confirmed all four resources, including the empty-day dashboard and 14 weekly lessons; no private responses were saved in the repository or GitHub issues.

The HTML parser, its explicit `src/data/browserLinks.ts` URL-policy helper and `parseWeeklyTimetable.ts` are compiled into `parserSource.generated.ts` at development time. After editing any of them, run `npm run generate:parser`; `npm test` checks source freshness. No other runtime imports may enter generated parsers. Do **not** copy parser code with `Function.toString()`: Hermes may return a `[bytecode]` placeholder instead of executable source. A regression test reproduces this engine behavior through the request interface.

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
