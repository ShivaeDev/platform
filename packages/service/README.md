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

The app provides the mail transport once, to the service's Layer: `Welcome.layer.pipe(Layer.provide(mailTransport))`. The mail is only an example; a real app sends its mails with [`@shivaedev/email`](https://github.com/ShivaeDev/platform/tree/main/packages/email#readme).

**Is it a service at all?** It is when it holds something that outlives a call: a connection to the outside, such as the mail transport here, or a cache that its callers share. Work that holds nothing is a plain `Effect.fn`, and that may read `SessionUser` itself.

## Write an operation

Each one is an `Effect.fn` in a file of its own, beside `service.ts`. What it needs, it takes with `yield*`, and `requires` names it. What it opens is closed by the caller's scope, such as `Effect.scoped`.

## Keep something between calls

`initialize` makes what the service owns, such as a cache or a lock. An operation that uses it is a function of it, and `add(total)` here returns the `Effect.fn`:

```ts
export const Totals = defineService({
	id: "app/Totals",
	initialize: Ref.make(0),
	methods: (total) => ({ add: add(total) }),
	requires: [],
});
```

**Everybody shares this state,** since the host builds a service once. Nothing about one person belongs in it unless it is stored under their id.

## When it does not compile

The error carries a name that says why. Two of them do not say what to do:

- `ScopeCannotBeDeclaredAsServiceRequirement`: remove `Scope.Scope` from `requires`. It comes from the Layer or from the caller.
- `GenericOrStructurallyOverloadedMethodsAreUnsupported`: wrap the operation in `genericMethod` from `@shivaedev/service/genericMethod.ts`, as in `methods: () => ({ read: genericMethod(read) })`. Its callers then have to provide what it needs.

## Test it

A story puts its own in the place of a service at the edge of the app: `Layer.succeed(Welcome, { send: … })`.

## Install

An application on `@shivaedev/platform` already has it. Another one runs `pnpm add @shivaedev/service effect`.
