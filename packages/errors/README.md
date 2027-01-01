# @shivaedev/errors

The failures an application tells its users about, such as `NotFound` and `Conflict`, as classes that the server and the browser share. It also keeps secrets out of the failures that nobody expected.

```ts
import { Effect } from "effect";
import { Conflict, NotFound } from "@shivaedev/errors/taxonomy.ts";

export const rename = Effect.fn("Notes.rename")(function* (id: string, name: string) {
	const note = yield* findNote(id);
	if (note === undefined) {
		return yield* new NotFound({ message: "This note is gone." });
	}
	if (yield* isTaken(name)) {
		return yield* new Conflict({ field: "name", message: "Name is taken" });
	}
	return yield* save({ ...note, name });
});
```

A [form](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme) shows "Name is taken" beside its `name` input. Elsewhere the person reads the message as a notice.

## Choose a failure

Take a class from `taxonomy.ts` when the caller asked for something that cannot be done. The person reads your `message`, so write it for them. `BadRequest` and `Conflict` also take the `field` that is wrong.

Do not raise an outage or a bug yourself. A lost database connection or an [outside service](https://github.com/ShivaeDev/platform/tree/main/packages/http#failures) that is away reaches the person as `ServiceUnavailable`, and anything unexpected as `InternalServerError`, both in [your app's words](https://github.com/ShivaeDev/platform/tree/main/packages/server#find-out-what-went-wrong). Raise `ServiceUnavailable` only to say what they can do meanwhile, because your own `message` stays as it is.

A name that the database refuses because it exists becomes a `Conflict` only when you [map it](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-several-things-together).

A module from [`@shivaedev/contract`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#say-no) declares what its operations fail with by itself. An RPC written by hand has to list each class in its `error`, and one that it leaves out reaches the browser as `InternalServerError`.

### Your own failure

When the screen has to do something special, declare a class of your own in the feature. It needs a `message`:

```ts
import { Schema } from "effect";

export class InviteUsed extends Schema.TaggedError<InviteUsed>()("InviteUsed", { message: Schema.String }) {}
```

In the browser, `Effect.catchTag("InviteUsed", …)` handles it. `rejectedField(error)` from `@shivaedev/errors/rejectedField.ts` tells which input any of these failures is about.

## Retry what may pass

`TooManyRequests`, `ServiceUnavailable` and `AuthUnavailable` may pass on their own, so live queries in the browser ask again without a word from you. A class of your own does the same with this getter:

```ts
get isTransient(): true {
	return true;
}
```

On the server, retry with `backoff`, which keeps clients that failed together from all coming back together. **Without `times` it never gives up:**

```ts
import { backoff } from "@shivaedev/errors/backoff.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";

const report = readReport.pipe(Effect.retry({ schedule: backoff("1 second", "30 seconds"), times: 5, while: isTransientFailure }));
```

## Keep secrets out of failures

The hosts of `@shivaedev/server` mask logs, traces, error reports and the failures they send to the browser. [Mark your own secrets](https://github.com/ShivaeDev/platform/tree/main/packages/server#keep-secrets-out-of-the-logs) once, on the field. Two things surprise people:

- A name that contains `token`, `secret`, `password`, `cookie` or `apiKey` is masked without a mark. A harmless count called `inputTokens` therefore shows as `<redacted>` in your logs.
- A failure that you send to the browser on purpose loses a marked field too. Give the field another name there when the person has to see the value.

Where no such host runs, such as in a script, nothing is masked. Use `redact(value)` from `@shivaedev/errors/redact.ts` before you print it, or wrap the logger in `redactingLogger` from `@shivaedev/errors/adapters/redactingLogger.ts`. Both know names, not sentences. `maskedPath` from `@shivaedev/errors/maskedPath.ts` hides the ids in an address path, and `redactBrowserText` from `@shivaedev/errors/redactBrowserText.ts` what a person typed that a browser's error quotes.

## Answer a plain HTTP request

A route without RPC answers with the same classes as an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem:

```ts
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { UnsupportedMediaType } from "@shivaedev/errors/taxonomy.ts";

const refused = problemResponse(new UnsupportedMediaType({ message: "JSON only" }));
// 415 { "type": "about:blank", "status": 415, "title": "Unsupported Media Type", "detail": "JSON only" }
```

The message of `ServiceUnavailable`, `AuthUnavailable` and `InternalServerError` stays out of the answer.

## Install

An application on `@shivaedev/platform` already has it. Another one runs `pnpm add @shivaedev/errors effect`. Every module runs in the browser and on the server.
