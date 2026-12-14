# Native read-only implementation review

Internal working-tree review, including untracked files; no commit or push was made. Baseline is the earlier website-wrapper implementation described in the conversation, not a misleading committed diff against the initial Expo scaffold.

## Standards

Two consequential findings were identified and fixed:

- Cancelled sign-in could reconnect through a late callback. SessionLifecycle now invalidates attempts and the authentication host is unmounted on cancellation.
- Logout could claim success before university-session invalidation. It now distinguishes pending, confirmed and unconfirmed remote sign-out; no academic records restore automatically on a later launch.

Follow-up review found no unresolved consequential findings in these paths. Non-virtualized grade-history rendering remains a performance follow-up for unusually large histories, not a correctness finding for this iteration.

## Spec

Five findings were identified and fixed:

- Changed announcement widgets or error alerts could appear as empty data: require explicit recognized empty-state messages.
- Not-yet-requested resources could briefly appear empty: expose loading until a result or error exists.
- Cancelled authentication could reconnect: invalidate the attempt and reject stale callbacks.
- Yesterday's empty timetable could still say today has no classes: use wording tied to the displayed fetched schedule.
- Missing grade bodies or reordered columns could be accepted: require the complete verified column mapping and a table body.

Regression fixtures cover the parser and session/request safeguards. All three live source routes were parsed successfully after the stricter column validation. Physical-device authentication and populated native-screen behavior remain unverified; a desktop parser test does not establish those.

Summary: Standards — 0 unresolved consequential findings, with a known grade-list performance follow-up. Spec — 0 known unresolved findings beyond the explicit first-iteration limits.

## Reported iPhone parsing failure

The user subsequently reported that the native screens could not load data. The desktop/live parser checks had not exercised Hermes function-source serialization. The request builder used `parsePortalDocument.toString()`; Hermes can synthesize `function ...(a0, a1) { [bytecode] }`, which throws when used as the WebView parser. That exception was incorrectly classified as a network failure.

A regression exercising the actual request interface with this documented Hermes representation failed with `NETWORK` before the fix. The parser is now bundled as generated, self-contained JavaScript source, with no runtime function serialization. The same regression passes. Request and unexpected parser failures have distinct codes, exposed only as non-sensitive development diagnostics. A compiled-iOS-module check and a live read-only grade request also passed; neither is claimed as physical-device verification.

Prevention: cross-runtime code must be a bundled source asset, not a stringified native-runtime function. Generated-source drift is checked before the test suite. Physical iPhone re-test remains required.
