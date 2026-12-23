# Apps for your own machine

A tool that runs beside its user needs no sign-in, and often no database and no port.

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

## On a socket file

`config.socketPath` of `appHost` serves the app on a Unix socket in place of a port. Give a `port` as well to have both.

```ts
config: { socketPath: "/home/me/.notes/notes.sock" },
```

Only your own user can open the file. It is removed when the app stops, and one that a crash left behind is replaced. A second start is refused while the first one runs. If the app was killed in the middle of its start, delete the `.notes.sock.starting` beside it.

## Keep its traces

`pnpm dev` records [traces in a file](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/traces.md#on-your-machine). To record them outside development too, provide the recorder:

```ts
import { SecureRandom } from "effect/crypto";
import { localTracing } from "@shivaedev/server/localTracing.ts";

const Traces = localTracing({ path: "/home/me/.notes/traces.db" }).pipe(Layer.provide(SecureRandom.layerWebCrypto));
const Main = Host.pipe(Layer.provide(Traces));
```
