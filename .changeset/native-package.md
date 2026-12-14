---
"@shivaedev/native": minor
"@shivaedev/platform": minor
---

### Added

- `@shivaedev/native`: a new package for the phone app that wraps a web application. `defineNativeApp` from `@shivaedev/native/defineNativeApp.ts` checks one declaration of the app's id, host and optional association with the site. `nativeOrigins(app)` returns the two origins the app's page calls from, for `defineAuth`. `nativeAssociation(app)` is a Layer of routes that serves `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association`. The package does not create the Android or iOS project.
- `@shivaedev/platform`: depends on `@shivaedev/native`.
