# @shivaedev/environment

One fail-closed answer to "is this process a deployment?" for Effect applications. Only `NODE_ENV=development` or `NODE_ENV=test` counts as development; a deployment that forgets `NODE_ENV` or names it `staging` still gets production behavior.

## Why you want this

Development conveniences leak secrets when they reach a deployment. A mailer that prints password-reset links to stdout is handy on a laptop and a credential leak on a server. If every package decides for itself what an unset `NODE_ENV` means, one of them will guess development. This package makes that decision once, and the safe way round:

```ts
import { Effect } from "effect";
import { isDeployment } from "@shivaedev/environment/deployment.ts";

const mailer = Effect.gen(function* () {
	return (yield* isDeployment) ? "resend" : "log";
});
```

## Using it

`deployment.ts` exports two Effect `Config` values that read `NODE_ENV` through the current `ConfigProvider`:

- `runtimeMode` is `"development"` when `NODE_ENV` is exactly `development`, `"test"` when it is exactly `test`, and `"deployment"` for every other value, an empty value or no value.
- `isDeployment` is `true` exactly when `runtimeMode` is `"deployment"`.

When the current `ConfigProvider` has no `NODE_ENV`, both read it from the process environment instead. Hosts and test kits often provide a `ConfigProvider` built from their own record, and the process that runs them, such as Vitest with `NODE_ENV=test`, still decides; a provider that sets `NODE_ENV` itself wins. `ProcessConfigProvider` is the `Context.Reference` that holds the process environment, `ConfigProvider.fromEnv()` by default; a story that simulates a process without `NODE_ENV` provides it with `ConfigProvider.fromUnknown({})`.

Yield them like any `Config` inside `Effect.gen`, or read them in a Layer. Use `isDeployment` for behavior that only differs between a developer's process and a deployment, such as which mailer runs or whether a public URL may default to `127.0.0.1`. Read `runtimeMode` when development and test runs need different behavior, for example to keep test runs from writing local trace files.

Development entry points set `NODE_ENV` explicitly: `@shivaedev/server`'s development host starts the app with `NODE_ENV=development`, and Vitest sets `NODE_ENV=test`. Anything that starts a process for local use without them gets deployment behavior and must set `NODE_ENV=development` itself, and a test that spawns a child process with its own environment passes `NODE_ENV=test` to it.

Quality's `boundaries/node-env` rule reports any other module that reads `NODE_ENV` through `Config` or `process.env`, so this module stays the only reading.

Install it with `effect`:

```sh
pnpm add @shivaedev/environment effect
```
