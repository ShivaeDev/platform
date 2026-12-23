# Your own host

For someone who serves a contract without Platform's server. An app does not need this: its [modules](../README.md#put-them-in-a-module) serve themselves.

Without a module nobody writes the schemas for you, so each operation states what it returns, how it fails, who may read it and what it changes. `contract` groups them. Both sides import this file:

```ts
import { Effect, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";

const notes = collection("notes", Schema.Number);
const Note = Schema.Struct({ id: Schema.Number, title: Schema.String });

const Get = query("get", {
	payload: { id: Schema.Number },
	readPolicy: () => Effect.succeed(true),
	reads: ({ id }) => [notes.item(id)],
	rejections: { NotFound },
	success: Note,
});
const Rename = command("rename", {
	invalidates: ({ id }) => [notes.item(id)],
	payload: Note,
	success: Note,
});
export const Notes = contract("notes", { commands: [Rename], queries: [Get] });
```

`Notes` is a native `RpcGroup`. Give it handlers and serve it as [Effect's RPC](https://github.com/ShivaeDev/platform/blob/main/docs/framework/native-rpc.md):

```ts
import { Layer, Stream } from "effect";
import { RpcSerialization, RpcServer } from "effect/rpc";

const Handlers = Notes.toLayer({
	"notes.$changes": () => Stream.never,
	"notes.get": ({ id }) => findNote(id),
	"notes.rename": (note) => saveNote(note),
});
export const Routes = RpcServer.layerHttp({ group: Notes, path: "/rpc", protocol: "http" }).pipe(
	Layer.provide([Handlers, RpcSerialization.layerJson]),
);
```

A client gets answers from this host, but no live updates: `$changes` stays silent. For those, build it from two pieces of `@shivaedev/server`:

- `yield* servedGroup(Notes, true)` from `servedGroup.ts` gives you the `group` to serve and the `guards` Layer to provide. They check read policies and announce what a command changed. Pass `false` for a host without a WebSocket.
- `servedHandlers(Notes, Handlers)` from `servedHandlers.ts` replaces the silent `$changes` with a real one.

A change is announced only when the host also provides `Reactivity` and `LiveServer`.
