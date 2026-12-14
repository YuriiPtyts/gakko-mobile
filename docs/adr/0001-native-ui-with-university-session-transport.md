# Native UI with an isolated university-session transport

Status: accepted for the read-only first iteration.

The user rejected the original website wrapper and requested native screens using university data. Inspection found HTML responses for grade history and announcements, and PJATK ADFS authentication tied to GAKKO's own callback. We have no independent registered OAuth client.

Use React Native screens and a small read-only data interface. For compatibility with the current Expo Go preview, keep authentication and credentialed GET requests in an isolated WebView session. Convert responses to typed records before they reach native state. Show the WebView only for sign-in; do not restyle/display GAKKO as the app.

This avoids copying credentials or inventing unsupported API endpoints. It retains a browser engine as a transport dependency and is not direct native HTTP authentication. A native cookie adapter would require a development build and device validation; a supported university authentication integration would be preferable if available. The read-only data interface keeps that later transport change out of the screens.

Each app launch requires an explicit sign-in tap; university cookies are not used to expose records automatically. This prevents a retained cookie after an offline/interrupted logout from silently restoring account data. Logout clears local records immediately, but reports remote success only after a redirect-safe authentication check. Cancelled or superseded sign-in attempts cannot reconnect the native screens.

Code transferred into the WebView is bundled as explicit JavaScript source generated from the typed canonical parser. Native-runtime `Function.toString()` is not a transport: Hermes may retain only bytecode and return a non-executable placeholder. Tests check both generated-source freshness and the Hermes source-loss regression.
