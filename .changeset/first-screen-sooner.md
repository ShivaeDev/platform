---
"@shivaedev/build": patch
"@shivaedev/contract": patch
"@shivaedev/identity": patch
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/build`: The first list comes 0.3 to 0.5 seconds sooner on a middling phone when a signed-in person opens the app in a browser that does not remember her, such as after a sign-in with Google. A small inline script in the page's head asks for the session and opens the live connection while the app's scripts load. If your app sends a `script-src` content security policy, allow this script.
