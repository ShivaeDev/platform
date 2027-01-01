# @shivaedev/environment

Is this process a deployment, and at which address do people reach the app? Every Platform package asks here, so that no mail with a sign-in link is printed to a server's log because one of them guessed "development".

```ts
import { Effect } from "effect";
import { isDeployment } from "@shivaedev/environment/deployment.ts";

const mailer = Effect.gen(function* () {
	return (yield* isDeployment) ? "resend" : "log";
});
```

## Ask whether this is a deployment

Only `NODE_ENV=development` and `NODE_ENV=test` are none. **Everything else counts as a deployment, also a process without `NODE_ENV`.** `pnpm dev` and Vitest set it for you; a process that you start on your machine in another way needs `NODE_ENV=development`. `runtimeMode` from the same file tells the three apart.

## Link to the app

```ts
import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";

const inviteLink = Effect.gen(function* () {
	const { origin } = yield* Effect.orDie(publicOrigin);
	return new URL("/invite", origin).href;
});
```

`origin` comes from `PUBLIC_URL`, without its path. A deployment that has none does not start. On your machine it is `http://127.0.0.1:5173`, and `configured` is `false`. Without `Effect.orDie`, `pnpm generate` refuses an operation that reads it: a wrong setting is nothing that a person can answer.

## Test what a deployment does

A `ConfigProvider` that a test provides does not change `isDeployment`, because it reads the environment of the process. Provide `ProcessConfigProvider` instead:

```ts
import { ConfigProvider, Effect } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";

const deployed = Effect.provideService(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
```
