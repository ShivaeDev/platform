# @shivaedev/errors

The failures an application tells its users about, such as `NotFound` and `Conflict`, as classes that the server and the browser share. It also keeps secrets out of the failures that nobody expected before they reach a log, a trace or a screen.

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

A [form](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme) shows "Name is taken" beside its `name` input, and a [React](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme) screen shows "This note is gone." as a notice.

Install `@shivaedev/errors` beside `effect`. There is no root import: name the module, as above. Every module runs in the browser and on the server.

## Choose a failure

| The caller                                  | Fail with                                                                                                                                             | What the person sees                                  |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| asked for something that cannot be done     | `NotFound`, `Unauthorized`, `Forbidden`, `BadRequest`, `Conflict`, `PreconditionFailed`, `TooManyRequests`, `PayloadTooLarge`, `UnsupportedMediaType` | your `message`, so write it for them                  |
| did nothing wrong, the server cannot answer | `ServiceUnavailable`, `AuthUnavailable`, `InternalServerError`                                                                                        | your `message` too, so say what they can do meanwhile |

`BadRequest` and `Conflict` take the `field` that is wrong.

A module from [`@shivaedev/contract`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) declares what its operations fail with by itself. An RPC written by hand lists them:

```ts
import { Schema } from "effect";
import { Rpc } from "effect/rpc";
import { BadRequest, Conflict } from "@shivaedev/errors/taxonomy.ts";

export const Rename = Rpc.make("Rename", {
	error: Schema.Union([BadRequest, Conflict]),
	payload: { name: Schema.String },
	success: Schema.String,
});
```

A failure that the operation does not declare never reaches the browser. The web server answers it with `InternalServerError` and "Something went wrong. Try again.", and reports the real cause. A lost database connection, a deadlock, a timeout or an [outside service](https://github.com/ShivaeDev/platform/tree/main/packages/http#failures) that is away is answered with `ServiceUnavailable` and logged as a warning instead, when the operation declares `ServiceUnavailable`. [The server guide](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) shows how to put both texts in your application's own words with `wording`. The text for an outage comes only when nobody wrote one: a `ServiceUnavailable` that you raise yourself keeps your `message`.

A name that the database refuses because it exists is not turned into `Conflict` for you. Use [`mapSqlError`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#readme) in the operation.

### Your own failure

When the screen has to do something special, declare a class of your own in the feature. It needs a `message`:

```ts
import { Schema } from "effect";

export class InviteUsed extends Schema.TaggedError<InviteUsed>()("InviteUsed", { message: Schema.String }) {}
```

## Read a failure in the browser

`isNotFound`, `isUnauthorized`, `isForbidden`, `isBadRequest`, `isAuthUnavailable`, `isInternalServerError` and `isServiceUnavailable` recognize one class in plain code. In an Effect, `Effect.catchTag("Conflict", …)` handles any of them. `rejectedField` tells which input a failure is about, also for a class of your own that has a `field`:

```ts
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import { Conflict } from "@shivaedev/errors/taxonomy.ts";

const rejected = rejectedField(new Conflict({ field: "name", message: "Name is taken" }));
// Option.some({ field: "name", message: "Name is taken" })
```

## Retrying a transient failure

`TooManyRequests`, `ServiceUnavailable` and `AuthUnavailable` may pass on their own, so live queries in the browser ask again without a word from you. Give your own class the same getter when asking again can help:

```ts
import { Schema } from "effect";

export class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", { message: Schema.String }) {
	get isTransient(): true {
		return true;
	}
}
```

On the server, retry with `backoff`:

```ts
import { Effect } from "effect";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";

const report = readReport.pipe(Effect.retry({ schedule: backoff("1 second", "30 seconds"), times: 5, while: isTransientFailure }));
```

It waits about 1 second, then 2, 4 and so on up to about 30. Each wait is up to a fifth shorter or longer, so that clients that failed together do not all come back together. Without `times` it never gives up.

## Masking secrets in failures

The hosts of `@shivaedev/server` mask logs, traces and error reports, and the failures they send to the browser. What an operation returns when it succeeds is never masked.

Names that look like a credential are masked without any work: every name that contains `token`, `secret`, `password`, `cookie` or `apiKey`, and others like `iban` and `pin`. That includes harmless ones, so a count called `inputTokens` shows as `<redacted>` in your logs.

An e-mail address, a health value or a private note does not look like a credential. Mark it once, on the model that its repository is built on:

```ts
import { Schema } from "effect";

const Weight = Schema.Number.annotate({ sensitive: true });
```

Every host that builds the repository then masks the field by its name. Three kinds of value need a mark elsewhere:

- What you read with raw SQL has no model. Decode it with an exported Schema class, mark the field there and return its instances.
- What a caller sends is marked in the operation's `payload`.
- What only a job or another company's service handles goes into `sensitiveKeys: ["customerReference"]` in the description of the app.

Masking goes by the field's name, not by its value. A weight inside a sentence, as in ``Effect.logInfo(`Saved ${weight} kg`)``, stays readable. Log it as a field: `Effect.logInfo("Saved", { weight })`.

An error's own name and the function, file and line of its stack stay readable in your logs, also when a field called `name` or `message` is marked. The error's message is masked when `message` is.

A failure that you send to the browser on purpose loses a marked field too. Give the field another name there when the person has to see the value.

When a mark cannot work, the host does not start, and its message names the field:

- `SensitiveFieldConflict`: the same operation uses the name once as sensitive and once as public. Rename one, or mark both.
- `InvalidRedactionMask`: the field's schema refuses the replacement value. Name one that it accepts and that is no secret:

```ts
import { Schema } from "effect";

const Amount = Schema.Number.check(Schema.isGreaterThan(0)).annotate({ redactionMask: 1, sensitive: true });
```

To mask something that you write outside these hosts, such as a script's log, see [mask your own output](https://github.com/ShivaeDev/platform/blob/main/packages/errors/docs/mask-your-own-output.md).

## Answer a plain HTTP request

A route without RPC, such as a webhook receiver, answers with the same classes as an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem:

```ts
import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { UnsupportedMediaType } from "@shivaedev/errors/taxonomy.ts";

const refused = ProblemDetails.toResponse(problemDetails(new UnsupportedMediaType({ message: "JSON only" })));
// 415 { "type": "about:blank", "status": 415, "title": "Unsupported Media Type", "detail": "JSON only" }
```

The message of `ServiceUnavailable`, `AuthUnavailable` and `InternalServerError` stays out of the answer.
