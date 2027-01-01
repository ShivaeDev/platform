# Let strangers try your app

One press, no address and no password: a visitor becomes a guest, looks around in an app that is already full, and is gone a day later with everything they made. A guest is signed in like everybody else, so your screens and operations stay as they are. What a guest may not do is a permission that their role lacks.

1. **Say who a guest is.** Name the guests in `defineAuth`, with a role of their own:

   ```ts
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

2. **Close what costs money or leaves the app.** Protect mails, calls to other companies, invitations and AI with a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) that members have and guests lack. Otherwise a stranger can use them without an account.

3. **Fill the app.** `prepareGuest` runs as the new guest before they are let in, so it makes their first data with the operations and services you have. If it fails, they are not let in and can press again.

   ```ts
   const { routes, sessions } = yield* betterAuthMount(AppAuth, { prepareGuest: exampleNotes });
   ```

   In an app that [keeps time zones](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md), `AccountPreferencesStore` already answers with the visitor's time zone here, so make the example's times in it.

4. **Put the button on your page.** `startGuest()` ends once the server knows the visitor as the guest, so you can save at once what they made before:

   ```ts
   import { Effect } from "effect";
   import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
   import { send } from "@shivaedev/client/ui/send.ts";
   import { startGuest } from "@shivaedev/client/ui/startGuest.ts";

   const saveWish = ({ text }: { readonly text: string }) => Effect.andThen(startGuest(), api.wishes.save.run({ text }));

   // in the view of a page with `prerendered: true` and `who: "anybody"`
   checksSession(Button(h, "Try it", { runs: send(saveWish, { text }) })),
   ```

   `checksSession` tells the compiler that you thought of visitors, because `wishes.save` needs somebody signed in. A button that only starts the guest does without it: `send(startGuest)`. Take a [finished page](https://github.com/ShivaeDev/platform/tree/main/packages/client#a-page-that-is-there-before-javascript) when you save something: every other page is made anew when the visitor becomes a guest, and a refusal would go unseen. A React screen runs `auth.actions.startGuest`.

   Who is a guest or a member already stays who they are. One address starts five guests an hour.

With `auth` and `jobs` in the description, the framework erases the guests who came a day ago, and with them [all they own](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md). **An app without jobs keeps them for good** unless it runs `eraseOldGuests(AppAuth)` from `@shivaedev/identity/server/better-auth/eraseOldGuests.ts` itself, provided with `mountedAccountDeletion(AppAuth)` from the same folder.

The admin area leaves guests out of its people and numbers. To know how many came, call [`countUsage("Demos started", 1)`](https://github.com/ShivaeDev/platform/tree/main/packages/admin#count-what-people-use) in `prepareGuest`.

## Give the guest somebody to meet

An app in which people work together needs more than one person. `createGuest` of `UserProvisioning` makes them, and `asUser` does something as one of them:

```ts
import { asUser } from "@shivaedev/identity/server/asUser.ts";
import { UserProvisioning } from "@shivaedev/identity/server/UserProvisioning.ts";

const nora = yield* (yield* UserProvisioning).createGuest("Nora");
yield* writeNote("Milk and bread").pipe(asUser({ ...nora, permissions: [], role: Guest.name }));
```

Provide `UserProvisioning` with `mountedUserProvisioning(AppAuth)` from `@shivaedev/identity/server/better-auth/mountedUserProvisioning.ts`. Nobody can sign in as these people, and they leave after a day like every guest.
