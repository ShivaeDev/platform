# @shivaedev/service

Declare once what an Effect service requires, and write its operations as ordinary `Effect.fn` exports that `yield*` their dependencies. Callers use the service without providing those dependencies again. The service remains a native Context service with a native Layer, and its Layer is its lifetime.

## Why you want this

A service should say what it needs and what callers can do with it. When its operations take a mail client or a repository as arguments, that knowledge spreads into every caller and every caller can get it wrong. Here each operation reads what it needs from the environment:

```ts
import { Effect } from "effect";
import { MailTransport } from "#welcome/MailTransport.ts";

export const send = Effect.fn("Welcome.send")(function* (person: { readonly email: string; readonly name: string }) {
	const mail = yield* MailTransport;
	yield* mail.send({ subject: "Welcome", text: `Hello ${person.name}, your account is ready.`, to: person.email });
});
```

The service lists its requirements once and names its operations:

```ts
import { defineService } from "@shivaedev/service/defineService.ts";
import { MailTransport } from "#welcome/MailTransport.ts";
import { send } from "#welcome/send.ts";

export const Welcome = defineService({
	id: "app/Welcome",
	methods: () => ({ send }),
	requires: [MailTransport],
});
```

An application operation knows who asked, so its `run` yields the caller and gives the service the values it works with:

```ts
*run() {
	const { email, name } = yield* SessionUser;
	yield* (yield* Welcome).send({ email, name });
}
```

It passes no mail transport, because the application provides that port once, to the service's Layer. A service earns its place by holding such a port, or state its callers share. Work that holds nothing is a plain `Effect.fn`, which may yield the caller itself.

## Using it

### How to think about it

- **`requires`** lists every service that `initialize` and the operations read. The Layer captures them once and binds them: a caller does not provide them again, and one that provides its own value around a call does not replace them.
- **`initialize`** makes the state the service owns: caches, refs or locks. It never holds a dependency. Leave it out when there is none. Callers receive only the operations.
- **The Layer is the lifetime.** Each build runs `initialize` once, and every call on that build shares its state. The host builds a service once for everybody, so a service cannot require the caller.
- **Resources end with their owner.** What `initialize` acquires is released when the Layer's scope closes, or when the build fails or is interrupted. An operation that acquires a resource keeps `Scope.Scope` in its type, and its caller supplies that scope, for example with `Effect.scoped`.
- **Failures reach the caller** with the operation's own type, and the service handles the next call. A failure of `initialize` fails the Layer.

### Write a service

Each operation is an `Effect.fn("Service.operation")` export in its own file, beside the service's `service.ts`. The service file only lists the parts; Quality's `effect/service-definition-assembly` rejects inline bodies there.

```ts
import { Data, Effect } from "effect";
import { Prefix } from "#Prefix.ts";

export class NameMissing extends Data.TaggedError("NameMissing") {}

export const greet = Effect.fn("Greetings.greet")(function* (name: string) {
	const prefix = yield* Prefix;
	return name === "" ? yield* new NameMissing() : `${prefix}${name}`;
});
```

```ts
import { defineService } from "@shivaedev/service/defineService.ts";
import { greet } from "#greetings/greet.ts";
import { Prefix } from "#Prefix.ts";

export const Greetings = defineService({
	id: "app/Greetings",
	requires: [Prefix],
	methods: () => ({ greet }),
});
```

The Layer needs `Prefix`; a caller of `greet` needs only `Greetings` and handles `NameMissing`:

```ts
import { Effect, Layer } from "effect";

const live = Greetings.layer.pipe(Layer.provide(Layer.succeed(Prefix, "Hello ")));

const greeting = Effect.gen(function* () {
	const greetings = yield* Greetings;
	return yield* greetings.greet("Ada");
}).pipe(Effect.provide(live));
```

An operation that uses owned state is a function of that state, `todayTotal(state)`, which returns the `Effect.fn` operation. The assembly passes the state on: `methods: (state) => ({ todayTotal: todayTotal(state) })`.

A test replaces a service at an outside boundary with a native Layer: `Layer.succeed(Greetings, { greet: … })`.

### What the compiler says

A definition that does not tell the truth does not compile, and the error carries one of these names:

| Error                                                         | Cause and way out                                                            |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `MethodHasUndeclaredServiceRequirements<"write", Reactivity>` | The operation `write` reads `Reactivity`. List it in `requires`.             |
| `InitializerHasUndeclaredServiceRequirements`                 | `initialize` reads a service that `requires` does not list.                  |
| `ScopeCannotBeDeclaredAsServiceRequirement`                   | `Scope.Scope` comes from the Layer or the caller. Remove it from `requires`. |
| `ServiceMembersMustBeMethods`                                 | A member is an Effect. Make it a function that returns the Effect.           |
| `GenericOrStructurallyOverloadedMethodsAreUnsupported`        | The operation is generic or overloaded. Mark it with `genericMethod`.        |

`genericMethod(method)` from `genericMethod.ts` keeps a generic operation's signature, as in `methods: () => ({ preserve: genericMethod(preserve) })`. Its caller's requirements stay in the type, and so do the service's own, because the type of a generic operation is not changed.

A Stream that an operation returns as a value keeps its own requirements; provide them where the Stream runs.

### Install

```sh
pnpm add @shivaedev/service effect
```

`effect` is a peer dependency, and the package needs Node.js 24 or later. Import `defineService` from `@shivaedev/service/defineService.ts` and `genericMethod` from `@shivaedev/service/genericMethod.ts`.
