# Apps for your own machine

A tool that runs beside its user needs no sign-in, and often no database.

## Without a database

An app without a database starts with `appHost` in place of `webHost`, and needs no description:

```ts
import { start } from "@shivaedev/server/adapters/start.ts";
import { appHost } from "@shivaedev/server/appHost.ts";

start(appHost({ group: Api, handlers: Handlers, policy: "loopback" }));
```

Without a database, `GET /health` always answers 503.

## Without a sign-in

`policy: "loopback"` takes the place of `sessions`, also in what `web` returns to `webHost`. The app then answers this machine and nobody else, even when `HOST` tells it to listen everywhere. Other sites that are open in the browser are refused.

## Keep its traces

`pnpm dev` records [traces in a file](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/traces.md#on-your-machine). To record them outside development too, provide the recorder:

```ts
import { SecureRandom } from "effect/crypto";
import { localTracing } from "@shivaedev/server/localTracing.ts";

const Traces = localTracing({ path: "/home/me/.notes/traces.db" }).pipe(Layer.provide(SecureRandom.layerWebCrypto));
const Main = Host.pipe(Layer.provide(Traces));
```
