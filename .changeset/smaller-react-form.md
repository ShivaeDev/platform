---
"@shivaedev/form": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/form`: `emptyAsNull` is gone. For a number that may stay empty, keep this codec in your app: `Schema.Union([Schema.Literal(""), inner]).pipe(Schema.decodeTo(Schema.NullOr(Schema.toType(inner)), { decode: SchemaGetter.transform((value) => (value === "" ? null : value)), encode: SchemaGetter.transform((value) => (value === null ? "" : value)) }))`.
- `@shivaedev/form`: `Invalid` has no `formMessage`. Read the message about the form as a whole from `form.errorAt([])`.
- `@shivaedev/react`: `queryRoute` takes no `redirects`. A signed-out person goes to the sign-in page of the app on every route.
- `@shivaedev/react`: `NoticeDescriptor` and `NoticeFeedback` come from `@shivaedev/react/noticeTypes.ts` and no longer take a message type.
- `@shivaedev/react`: `permissionGuard` is one function that takes `session`, `signedOut`, `location` and `matches` together.

### Changed

- `@shivaedev/react`: when the server answers 404 for browser traces, the page pauses its traces for a minute and tries again, as after any other refusal. It no longer logs a warning and stops.
- `@shivaedev/react`: a `NoticeHost` inside another `NoticeHost` no longer stops the app. Mount one, as `notices` of `SessionApp`. With two, a notice shows in the host nearest to the command.
