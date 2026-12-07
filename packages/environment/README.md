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

`deployment.ts` exports three Effect `Config` values that read `NODE_ENV` through the current `ConfigProvider`:

- `runtimeMode` is `"development"` when `NODE_ENV` is exactly `development`, `"test"` when it is exactly `test`, and `"deployment"` for every other value, an empty value or no value.
- `isDevelopment` is `true` for the `development` and `test` modes.
- `isDeployment` is its negation.

`runtimeModeOf(value)` is the same decision as a plain function of a `NODE_ENV` value, or `undefined` when it is unset, for code that already holds the value, such as a test kit that builds a child process's environment.

Yield them like any `Config` inside `Effect.gen`, or read them in a Layer. Use `isDevelopment` or `isDeployment` for behavior that only differs between a developer's process and a deployment, such as which mailer runs or whether a public URL may default to `127.0.0.1`. Read `runtimeMode` when development and test runs need different behavior, for example to keep test runs from writing local trace files.

Development entry points set `NODE_ENV` explicitly: `@shivaedev/server`'s development host starts the app with `NODE_ENV=development`, and Vitest sets `NODE_ENV=test`. Anything that starts a process for local use without them gets deployment behavior and must set `NODE_ENV=development` itself.

Quality's `boundaries/node-env` rule reports any other module that reads `NODE_ENV` through `Config` or `process.env`, so this module stays the only reading.

Install it with `effect`:

```sh
pnpm add @shivaedev/environment effect
```
