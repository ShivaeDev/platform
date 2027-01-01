---
"@shivaedev/account": minor
"@shivaedev/client": patch
"@shivaedev/identity": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/native`: People sign in with Google in the installed app on Android and iPhone, and add a Google account on the account page. Google opens in the phone's browser and leads back into the app. An app that has Google on the web writes nothing for it. Run `sync` and release a new build to both stores.
- `@shivaedev/react`: The buttons for Google show in the installed app too.
- `@shivaedev/account`: The buttons for Google show in the installed app too.
- `@shivaedev/test-kits`: `installedPhone` has `signInPage()` and `leavesSignInPage(link?)`, for a story in which somebody goes to a provider's page and comes back.

### Breaking

- `@shivaedev/native`: In an app that has Google on the web, the buttons for Google also show in the installed app, and they do nothing in store builds from before this release. With the `updates` part, release a new build and raise `minimumBuild` to it in the same commit, before you deploy.
- `@shivaedev/identity`: A `SessionCredential` of your own needs `openProvider`, which opens a provider's page in the phone's browser. `startNative` brings it. In a phone shell that you built yourself, write it as [Other origins](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/other-origins.md#a-phone-shell-that-you-built-yourself) shows, or let it fail if you offer no provider.

### Changed

- `@shivaedev/client`: The page for a provider's refusal comes from the address of the page itself, so it is right in an installed iPhone app too.
