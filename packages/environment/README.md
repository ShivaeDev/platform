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

| `NODE_ENV`                       | `isDeployment` | `runtimeMode`   |
| -------------------------------- | -------------- | --------------- |
| `development`                    | `false`        | `"development"` |
| `test`                           | `false`        | `"test"`        |
| anything else, or nothing at all | `true`         | `"deployment"`  |

`pnpm dev` and Vitest set it for you. A process that you start on your machine in another way counts as a deployment until you give it `NODE_ENV=development`.

Both are Effect `Config` values, and both read the real environment of the process. A `ConfigProvider` that an app or a test provides does not change them.

## Link to the app

```ts
import { Effect } from "effect";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";

const inviteLink = Effect.gen(function* () {
	const { origin } = yield* publicOrigin;
	return new URL("/invite", origin).href;
});
```

`origin` comes from `PUBLIC_URL`, without its path. A deployment that has none does not start. On your machine it is `http://127.0.0.1:5173`, and `configured` is `false`.

## Test what a deployment does

Provide `ProcessConfigProvider` from `deployment.ts`:

```ts
import { ConfigProvider, Effect } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";

const deployed = Effect.provideService(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
```

## Install

An app has it from `@shivaedev/platform`. Elsewhere:

```sh
pnpm add @shivaedev/environment effect
```
