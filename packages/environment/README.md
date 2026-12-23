# @shivaedev/environment

One fail-closed answer to "is this process a deployment?" for Effect applications, and from it the application's public origin. Only `NODE_ENV=development` or `NODE_ENV=test` counts as development; a deployment that forgets `NODE_ENV` or names it `staging` still gets production behavior.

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

`deployment.ts` exports two Effect `Config` values that read `NODE_ENV` from the process environment:

- `runtimeMode` is `"development"` when `NODE_ENV` is exactly `development`, `"test"` when it is exactly `test`, and `"deployment"` for every other value, an empty value or no value.
- `isDeployment` is `true` exactly when `runtimeMode` is `"deployment"`.

`NODE_ENV` describes the process, not the application's configuration, so both read it only from the process environment and never from the current `ConfigProvider`: a host or test kit that provides its own record cannot change the answer. `ProcessConfigProvider` is the `Context.Reference` that holds the process environment, `ConfigProvider.fromEnv()` by default; a story that simulates a deployment or a process without `NODE_ENV` provides it, for example with `ConfigProvider.fromUnknown({})`.

Yield them like any `Config` inside `Effect.gen`, or read them in a Layer. Use `isDeployment` for behavior that only differs between a developer's process and a deployment, such as which mailer runs or whether a public URL may default to `127.0.0.1`. Read `runtimeMode` when development and test runs need different behavior, for example to keep test runs from writing local trace files.

Development entry points set `NODE_ENV` explicitly: `shivaedev-build dev` starts the app with `NODE_ENV=development`, and Vitest sets `NODE_ENV=test`. Anything that starts a process for local use without them gets deployment behavior and must set `NODE_ENV=development` itself, and a test that spawns a child process with its own environment passes `NODE_ENV=test` to it.

`publicOrigin.ts` exports `publicOrigin`, the application's public origin, which auth trusts and auth emails link to. It reads `PUBLIC_URL` from the current `ConfigProvider` as a URL and yields `{ origin, configured }`, where `origin` drops any path. A deployment requires it and fails with a configuration error naming `PUBLIC_URL` when it is unset; a development or test process without it gets `http://127.0.0.1:5173`, Vite's development origin, with `configured: false`, so a reader that accepts any loopback port in development, such as identity's auth mount, can tell the default from a configured origin. A `PUBLIC_URL` that is not a URL fails even in development instead of falling back to the default.

```ts
import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";

const inviteLink = Effect.gen(function* () {
	const { origin } = yield* publicOrigin;
	return new URL("/invite", origin).href;
});
```

`networkOrigin.ts` exports `networkOrigin`, which is `PUBLIC_URL` when it is plain HTTP at an address other than this machine's own names, as when a developer opens the app on a phone, and `None` otherwise.

`adapters/localSettings.ts` exports `localSettings`, which reads `.env.local` of the current folder into the process, if the file is there. A variable that is set already keeps its value. The commands of `@shivaedev/server` and `@shivaedev/build` run it first.

Quality reports any other module that reads `NODE_ENV` or `PUBLIC_URL` through `Config` or `process.env`, so this package stays the only reading of both.

Install it with `effect`:

```sh
pnpm add @shivaedev/environment effect
```
