# @shivaedev/service

Make a service of an Effect app: say once what it needs, and write what it does as ordinary functions. Whoever calls it needs only the service.

```ts
// welcome/send.ts
import { Effect } from "effect";
import { MailTransport } from "#welcome/MailTransport.ts";

export const send = Effect.fn("Welcome.send")(function* (person: { readonly email: string; readonly name: string }) {
	const mail = yield* MailTransport;
	yield* mail.send({ subject: "Welcome", text: `Hello ${person.name}, your account is ready.`, to: person.email });
});
```

```ts
// welcome/service.ts
import { defineService } from "@shivaedev/service/defineService.ts";
import { MailTransport } from "#welcome/MailTransport.ts";
import { send } from "#welcome/send.ts";

export const Welcome = defineService({
	id: "app/Welcome",
	methods: () => ({ send }),
	requires: [MailTransport],
});
```

An operation of the app knows who asked, and gives the service the values that it works with:

```ts
*run() {
	const { email, name } = yield* SessionUser;
	yield* (yield* Welcome).send({ email, name });
}
```

It says nothing of the mail transport, because the app provides that once, to the service's Layer:

```ts
const live = Welcome.layer.pipe(Layer.provide(mailTransport));
```

The mail is only an example here. A real app sends its mails with [`@shivaedev/email`](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme).

**Is it a service at all?** It is when it holds something that outlives a call: a connection to the outside, such as the mail transport here, or a cache that its callers share. Work that holds nothing is a plain `Effect.fn`, and that may read `SessionUser` itself.

## Write an operation

Each one is an `Effect.fn("Service.operation")` in a file of its own, beside `service.ts`, which only lists them. Quality checks both.

- **What it needs,** it takes with `yield*`, never as an argument. Name it in `requires`, or the service does not compile. A caller cannot put something else in its place.
- **How it fails** reaches the caller with its type.
- **What it opens** is closed by the caller's scope, such as `Effect.scoped`.

## Keep something between calls

`initialize` makes what the service owns, such as a cache or a lock. It runs once for each Layer that is built, and what it opens is closed with that Layer. An operation that uses it is a function of it:

```ts
export const Totals = defineService({
	id: "app/Totals",
	initialize: Ref.make(0),
	methods: (total) => ({ add: add(total) }),
	requires: [],
});
```

`add(total)` returns the `Effect.fn`. **Everybody shares this state,** since the host builds a service once. So a service cannot require `SessionUser`, and nothing about one person belongs in it unless it is stored under their id.

## When it does not compile

The error carries a name that says why:

| Error                                                         | What to do                                                                        |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `MethodHasUndeclaredServiceRequirements<"write", Reactivity>` | The operation `write` uses `Reactivity`. Name it in `requires`.                   |
| `InitializerHasUndeclaredServiceRequirements`                 | Name in `requires` what `initialize` uses.                                        |
| `ScopeCannotBeDeclaredAsServiceRequirement`                   | Remove `Scope.Scope` from `requires`. It comes from the Layer or from the caller. |
| `ServiceMembersMustBeMethods`                                 | Make the member a function that returns the Effect.                               |
| `GenericOrStructurallyOverloadedMethodsAreUnsupported`        | Wrap the operation: `methods: () => ({ read: genericMethod(read) })`.             |

`genericMethod` comes from `@shivaedev/service/genericMethod.ts`. The type of such an operation stays as you wrote it, so its callers see what the service needs, too.

## Test it

A story puts its own in the place of a service at the edge of the app: `Layer.succeed(Welcome, { send: … })`.

## Install

An application on `@shivaedev/platform` already has it. Another one adds it with:

```sh
pnpm add @shivaedev/service effect
```
