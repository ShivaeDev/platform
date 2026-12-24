---
"@shivaedev/create-app": minor
"@shivaedev/server": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: A story picks from a list by the words on the screen: `select({ label: "Destination" }, "Paris")`. A hidden value such as `"par"` is refused, and the message lists the words you can use instead.

### Added

- `@shivaedev/server`: The worker brings `UserDirectory`, as the web server does, so a job can look up the address and name of the person it mails. Remove `betterAuthUserDirectory(...)` from the `services` of your `jobs`.
- `@shivaedev/create-app`: `create-app resource` also writes a form with the title field and puts a link to the page into the menu. Its story adds an item through the form.
- `@shivaedev/create-app`: `startWorker()` in the stories of a new app can start a daily job with `trigger(YourSchedule)`, and knows the app's address, so a story reads a mail with a link in it.
- `@shivaedev/create-app`: A new app is ready for the phone guide of `@shivaedev/native`: `makeAuth` takes the phone's `credential`, and the page and its notices keep clear of a phone's clock, notch and home bar.

### Fixed

- `@shivaedev/create-app`: The menu of a new app has space between its links and stands above the page's content. It holds Home, Administration, Your account and Sign out beside your modules' links, on every page, and shows only to people who are signed in.
- `@shivaedev/create-app`: `create-app resource` uses the release that made the app, so the new files compile also right after a newer release.
