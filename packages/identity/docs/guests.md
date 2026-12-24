# Let strangers try your app

One press, no address and no password: a visitor becomes a guest, looks around in an app that is already full, and is gone a day later with everything they made. A guest is signed in like everybody else, so your screens stay as they are. Your operations refuse guests until you open them.

1. **Say who a guest is.** Name the guests in `defineAuth`, with a role of their own:

   ```ts
   import { role } from "@shivaedev/access/role.ts";
   import { roleSet } from "@shivaedev/access/roleSet.ts";
   import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

   export const Member = role("member", [PublishNotes]);
   export const Guest = role("guest", []);

   export const AppAuth = defineAuth({
   	defaultRole: Member.name,
   	guests: { name: "Guest", role: Guest.name },
   	options: { emailAndPassword: { enabled: true } },
   	roles: roleSet(Member, Guest),
   });
   ```

   Guests need one more column, so [write the migration](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later).

2. **Open what guests may do.** Say `guests: true` on each operation that they need:

   ```ts
   export const List = query("list", {
   	guests: true,
   	*run() {
   		return yield* (yield* Notes).findMany({ where: { ownerId: (yield* SessionUser).id } });
   	},
   });
   ```

   Leave it out where a call costs money or leaves the app: mails, calls to other companies, invitations and AI. Anybody can become a guest again and again, so no limit for each person holds them. The server refuses a guest there before `run` starts, with "Create an account to do this."

   An operation of a module with `MaybeAuthenticated` or without `middleware` is open to strangers, and so to guests too. To hide a button from guests, give members a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) that guests lack, and ask `useCan`.

3. **Fill the app.** `prepareGuest` runs as the new guest before they are let in, so it makes their first data with the operations and services you have:

   ```ts
   const { routes, sessions } = yield* betterAuthMount(AppAuth, { prepareGuest: exampleNotes });
   ```

   The guest waits for it. If it fails, they are not let in and can press again.

4. **Put the button on your page.** `startGuest` is a command, like those of `accountClient`:

   ```ts
   import { anonymousClient } from "better-auth/client/plugins";
   import { createAuthClient } from "better-auth/react";
   import { startGuest } from "@shivaedev/identity/client/startGuest.ts";

   const client = createAuthClient({ baseURL: window.location.origin, plugins: [anonymousClient()] });

   export const tryTheApp = startGuest(client);
   ```

   A guest who presses again stays the guest they are. One address starts five guests an hour.

With `auth` and `jobs` in the description, the framework erases every hour the guests who came a day ago, and with them [all they own](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md). An app without jobs runs `eraseOldGuests(AppAuth)` from `@shivaedev/identity/server/better-auth/eraseOldGuests.ts` itself.

Guests get no mail, and the admin area leaves them out: its people, its sessions, its new people and what is used. A number that you [count yourself](https://github.com/ShivaeDev/platform/tree/main/packages/admin#count-what-people-use) includes them, so `countUsage("Demos started", 1)` in `prepareGuest` tells you how many came.

## Give the guest somebody to meet

An app in which people work together needs more than one person. `createGuest` of `UserProvisioning` makes them, and `asUser` does something as one of them:

```ts
import { asUser } from "@shivaedev/identity/server/asUser.ts";
import { UserProvisioning } from "@shivaedev/identity/server/UserProvisioning.ts";

const nora = yield* (yield* UserProvisioning).createGuest("Nora");
yield* writeNote("Milk and bread").pipe(asUser({ ...nora, permissions: [], role: Guest.name }));
```

Provide `UserProvisioning` with `mountedUserProvisioning(AppAuth)`. Nobody can sign in as these people, and they leave after a day like every guest.
