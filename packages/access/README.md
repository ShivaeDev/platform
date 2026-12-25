# @shivaedev/access

Says once which role in your app may do what. The server checks a request against it, and the browser hides a button by the same rule.

```ts
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";

export const PublishNotes = permission("notes.publish");
export const ReadStatistics = permission("statistics.read");

export const Member = role("member", [PublishNotes]);
export const Owner = role("owner", [PublishNotes.any, ReadStatistics]);

export const AppAccess = roleSet(Member, Owner);
```

A member may publish their own notes. The owner may publish anybody's, because `.any` reaches what belongs to other people too. Each role has exactly what its list names: there are no wildcards, and no role takes over what another one has.

Give `AppAccess` to [your sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something). It stores one role for each person and refuses a request that their role does not allow. In React, [`useCan`](https://github.com/ShivaeDev/platform/tree/main/packages/react#who-may-open-it) hides what they may not use.

## Ask what a role may do

```ts
import { hasPermission } from "@shivaedev/access/permission.ts";

const mayPublish = hasPermission(AppAccess.grants("member"), note.authorId === user.id ? PublishNotes : PublishNotes.any);
const whoSeesStatistics = AppAccess.holders(ReadStatistics); // ["owner"]
```

`hasPermission` takes any list of permissions, also that of the person who is signed in: `user.permissions`. **It does not know whose record it is.** Compare the owner yourself and then choose the permission, as above.

Ask for a permission and not for the name of a role. Then a new role needs no change in the code that asks.

## Read a stored role

`AppAccess.Role` is the Schema of the role names, for a table or a contract of your own:

```ts
const Invitation = Schema.Struct({ email: Schema.String, role: AppAccess.Role });
```

A name that is not in the set does not decode. `yield* AppAccess.resolve(stored)` reads a name and gives the role with its permissions.

## Refuse without `@shivaedev/identity`

A server with a sign-in of its own fails with `unauthorized()` or `forbidden(PublishNotes)` from `@shivaedev/access/refusal.ts`. The person reads "Sign in to continue" or "You do not have permission to do this.", and your log names the permission that was missing.

## Install

```sh
pnpm add @shivaedev/access effect
```
