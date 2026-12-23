# An app for one person on their own computer

For a program that somebody starts on their own computer and opens in a browser or a window. It has no sign-in page: the one person is written in the code, and the program hands its own page the key.

```ts
import { Effect, Layer, Redacted } from "effect";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { localOwner } from "@shivaedev/identity/server/localOwner.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";

const Read = permission("app.read");
const Manage = permission("app.manage");
const roles = roleSet(role("owner", [Read, Manage]), role("reader", [Read]));

export const web = Effect.gen(function* () {
	const local = yield* localOwner({ owner: { id: "owner", name: "Ada", email: "ada@example.test", role: "owner" }, roles });
	yield* openWindow(Redacted.value(local.token));
	return { assets: { root: "dist", spa: true }, sessions: Layer.succeed(SessionPolicy, local.sessions) } satisfies WebOptions;
});
```

`openWindow` is yours. The page names the key with `makeClient(contracts, { bearerToken: Effect.succeed(token) })`, and a program sends `Authorization: Bearer <token>`. The key is new at every start. Operations read `SessionUser` and check permissions as in any other app.

Only this computer gets in, and only with a key: a website that the person has open in the same browser is refused. For a window that has an origin of its own, pass it as `nativeOrigins` to `localOwner`.

## Give a program a key of its own

A script or an agent gets a key that stays valid, with the permissions of one role. It needs a table, so run `machineTokenMigration` from `@shivaedev/identity/server/machineTokenMigration.ts` as one of your migrations:

```ts
const machine = yield* local.machines.issue({ name: "reader agent", scope: "reader" });
yield* local.machines.revoke(machine.id);
```

- **`machine.token` is shown once.** The database keeps only a fingerprint of it.
- **The program acts as the owner.** `SessionUser.id` is the owner's, so protect what a program may not do with a permission.
- **After `revoke`** the next request is refused.

Anybody who reaches your operation can issue a key with it, so give that operation a permission too.
