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

A member may publish their own notes. The owner may publish anybody's, because `.any` reaches what belongs to other people too. No role takes over what another one has.

Give `AppAccess` to [your sign-in](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something). It stores one role for each person and refuses a request that their role does not allow. On a page, the button to something they may not do [stays away by the same rule](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md#reading-in-a-part-of-a-page-or-a-menu).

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

`yield* AppAccess.resolve(stored)` reads a name and gives the role with its permissions.

## Refuse without `@shivaedev/identity`

A server with a sign-in of its own fails with `unauthorized()` or `forbidden(PublishNotes)` from `@shivaedev/access/refusal.ts`.

## Install

```sh
pnpm add @shivaedev/access effect
```
