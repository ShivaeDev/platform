---
"@shivaedev/admin": patch
"@shivaedev/create-app": patch
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `queryFailure` and `queryLoading` beside `loadFailure` are what every `QueryView` of the app shows while its query has nothing to show, so no place needs `loading` or `failure` for the look alone.

### Changed

- `@shivaedev/react`: a refresh that fails while a list, a page or an editor shows its data is now a notice with Retry in the app's `NoticeHost`, for every `useQuery` and not only for a route's query. Queries that fail with the same words share one notice, which goes when they answer or their page is left. An app without a `NoticeHost` shows nothing for them, so mount one. `NotFound` offers no Retry, because a deleted row stays gone.
- `@shivaedev/admin`: the jobs page reads again by itself while pg-boss is away, because `JobsUnavailable` is a transient failure.
- `@shivaedev/create-app`: the screen of a generated resource says why its list could not be read and offers Retry, where it showed "Loading…" for ever.

### Fixed

- `@shivaedev/react`: `QueryView` takes its content away when the person has lost the right to read it. It kept showing it above the failure.

### Breaking

- `@shivaedev/react`: the `cause` and `refusal` of `useQuery` say why there is nothing to show, and are empty while `data` is there, except for a read the server now refuses the person (`denied`). Search your client code for `.cause` and `.refusal` of a query, and delete each place that shows an error beside data: the notice says it now. A screen that asks for the `cause` first and returns an error page can keep doing so, and a failed refresh no longer replaces its content. `result` still holds every failure. The state of a route's `useQuery()` and of `useLoaderQuery` has no `cause` and no `refusal`, because it always has data.
- `@shivaedev/react`: `QueryView` shows the content alone once there is data, without "Refreshing…" and without the failure of a refresh below it, inside a `<div aria-busy style="display: contents">`. Its `loading` and `failure` are called only while there is no data. A selector that expects the content as a direct child, such as `section > ul`, or a layout that styles the direct children, such as `space-y-4`, needs a look.
