# Native read-only GAKKO client

## Accepted user request

Replace the website wrapper with React Native screens that request the same university resources and use a similar design with better mobile UX. First iteration is read-only: dashboard, timetable, grades and announcements. Preserve the earlier request to remove decorative/marketing clutter. Use real university data, not simulated account data.

## Implementation scope

- Native Expo Router tabs for dashboard, today's timetable, grade history and general EDUx announcements.
- Preserve the observed GAKKO visual vocabulary: Poppins, red accents, pale background and white 4px panels. Improve mobile legibility, navigation, refresh, search, semester filtering and expansion of details.
- Read only the three inspected GET routes. Parse inert HTML into typed records; reject changed/unsupported markup rather than fabricating empty data.
- Official PJATK sign-in only. No password capture, cookie/token extraction, record-changing submissions, analytics, or persistence of academic records.
- An isolated session WebView may handle authentication and the credentialed request transport for Expo Go compatibility. It must not be the main app interface. State this trade-off plainly rather than claiming direct native HTTP authentication.
- Clear records and pending requests on sign-out/session loss. Keep old data explicitly distinguishable from a successful refresh, including the schedule date in Warsaw.
- Leave the existing project and account setup intact. Do not commit or push without a separate user request.

## Explicit first-iteration limits

- Timetable shows the verified GAKKO today panel only; no full-week or group timetable integration.
- Announcement bodies are plain text; no attachments, active links, or pagination.
- The web build is a layout preview, not a cross-origin authentication workaround.
- No changes to university records. Authentication sign-in/sign-out are allowed exceptions.

## Evidence and checks

Read-only inspection verified dashboard widget structure, the eight-column grade history table, and EDUx announcement cards. Live parser checks against all three signed-in routes succeeded; only counts/field names were reported, not private records. Synthetic fixtures cover the same structure.

Required checks: typecheck, lint, parser/client tests, Expo dependency/config diagnostics, iOS/Android bundle exports, and visual inspection at phone width. Physical-device authentication and session behavior remain a separate verification step.
