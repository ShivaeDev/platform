---
"@shivaedev/contract": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/react`: a page that is open while the app is deployed says "A new version is ready." with Reload, in every app that has a `NoticeHost`. An unexpected failure on such a page says that the page is out of date and offers Reload instead of Retry. In an installed app the same notice offers Restart, or the store.
- `@shivaedev/react`: `loadFailure` and `queryFailure` receive `action`, the word for the button that calls `retry`, and `kind` of an `UnexpectedFailure` can be `"outdated"`.
- `@shivaedev/contract`: `newerPage.ts` holds the newer page that a person can move to.

### Changed

- `@shivaedev/server`: a web server that runs no jobs starts without the warning about a missing `RAILWAY_GIT_COMMIT_SHA`.

### Breaking

- `@shivaedev/react`: `deployUpdate` is gone. Delete it with the banner that you drew from it and the version that your build put into the page.
- `@shivaedev/server`: `appHost` takes no `config.buildVersion`, and `platform.hostVersion.watch` names the script of the page in `assets`. Serve your pages through `assets`; a host that serves them with a route of its own announces nothing.
- `@shivaedev/native`: `pageUpdate` and `takePageUpdate` are gone. Delete the bar that you drew from them; `NoticeHost` offers the new page.
