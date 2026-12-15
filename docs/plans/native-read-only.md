# Native read-only GAKKO client

## Accepted user request

Replace the website wrapper with React Native screens that request the same university resources and use a similar design with better mobile UX. First iteration is read-only: dashboard, timetable, grades and announcements. Preserve the earlier request to remove decorative/marketing clutter. Use real university data, not simulated account data.

## Implementation scope

- Native Expo Router tabs for dashboard, today's timetable, grade history and general EDUx announcements.
- Preserve the observed GAKKO visual vocabulary: Poppins, red accents, pale background and white 4px panels. Improve mobile legibility, navigation, refresh, search, semester filtering and expansion of details.
- Read only the four inspected GET operations (three HTML views and attendance-week JSON). Convert responses into validated typed records; reject changed/unsupported markup/schema rather than fabricating empty data.
- Official PJATK sign-in only. No password capture, cookie/token extraction, record-changing submissions, analytics, or persistence of academic records.
- An isolated session WebView may handle authentication and the credentialed request transport for Expo Go compatibility. It must not be the main app interface. State this trade-off plainly rather than claiming direct native HTTP authentication.
- Clear records and pending requests on sign-out/session loss. Keep old data explicitly distinguishable from a successful refresh, including the schedule date in Warsaw.
- Leave the existing project and account setup intact. Do not commit or push without a separate user request.

## Explicit first-iteration limits

- Native weekly timetable uses the verified GAKKO attendance calendar, including date-based week/day selection. Separate general/group timetable services remain external; attendance marking is not supported.
- Announcement bodies remain inert plain text. Real safe HTTPS links/attachment URLs can be handed to the external browser explicitly; no in-app attachment download or pagination.
- The web build is a layout preview, not a cross-origin authentication workaround.
- No changes to university records. Authentication sign-in/sign-out are allowed exceptions.

## Evidence and checks

Read-only inspection verified dashboard widget structure, the eight-column grade history table, and EDUx announcement cards. Live parser checks against all three signed-in routes succeeded; only counts/field names were reported, not private records. Synthetic fixtures cover the same structure.

Required checks: typecheck, lint, parser/client tests, Expo dependency/config diagnostics, iOS/Android bundle exports, and visual inspection at phone width. Physical-device authentication and session behavior remain a separate verification step.

## Accepted usability follow-up

The user selected next-class summary, saved language, announcement links, better grade history and weekly-timetable investigation. They explicitly allowed one SDK-compatible storage module despite the earlier AFK dependency restriction. Expo SQLite stores only the language code; university records remain in memory. Next-class selection must use verified same-day times, never infer end times from start-only data, and stop using stale schedules. Grade sorting retains unknown dates/duplicates and uses a single virtualized list.

The initial separate weekly service inspection stopped at its login. The user's attendance screenshot subsequently exposed GAKKO's own calendar; read-only network inspection verified `/apiv2/api/attendance/student/week?weekStartDate=YYYY-MM-DD` and the real bounded JSON shape. This now supplies the native weekly view through the existing session. No endpoint was guessed. The inspected announcement feed currently contains placeholder title anchors only; actionable controls appear only for genuine safe URLs present in source content. Tests use synthetic records/anchors, not fabricated production account data.

The user selected a **Services hub**, not native implementations of every sidebar module. Include all 18 top-level sections, with native routes for implemented screens and verified official-site links elsewhere. Group/search the directory using existing Poppins, 4px white panels, red accents and one consistent outline icon library. Keep form submissions and university writes outside the app. Link destinations are taken from the inspected sidebar; no automatic prefetch or session/cookie transfer to external services.
