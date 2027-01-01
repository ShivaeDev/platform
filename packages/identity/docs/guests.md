# Let strangers try your app

One press, no address and no password: a visitor becomes a guest, looks around in an app that is already full, and is gone a day later with everything they made. A guest is signed in like everybody else, so your screens and operations stay as they are. What a guest may not do is a permission that their role lacks.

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

2. **Close what costs money or leaves the app.** Protect mails, calls to other companies, invitations and AI with a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) that members have and guests lack. The server then answers `Forbidden`, and `useCan` hides the button.

3. **Fill the app.** `prepareGuest` runs as the new guest before they are let in, so it makes their first data with the operations and services you have:

   ```ts
   const { routes, sessions } = yield* betterAuthMount(AppAuth, { prepareGuest: exampleNotes });
   ```

   In an app that [keeps time zones](account-day.md), `AccountPreferencesStore` already answers with the visitor's time zone here, so make the example's times in it.

   The guest waits for it. If it fails, they are not let in and can press again.

4. **Put the button on your page.** `startGuest` works in the app that [`sessionApp`](https://github.com/ShivaeDev/platform/tree/main/packages/client#open-an-app-on-effect-ui) made, with the `auth` it has:

   ```ts
   import { send } from "@shivaedev/client/ui/send.ts";
   import { startGuest } from "@shivaedev/client/ui/startGuest.ts";
   import { Button } from "@shivaedev/kit/Button.ts";

   Button(h, "Try it", { runs: send(startGuest) });
   ```

   It ends once the server knows the visitor as the guest, so you can save at once what they made before they had an account:

   ```ts
   const saveWish = ({ text }: { readonly text: string }) => Effect.andThen(startGuest(), api.wishes.save.run({ text }));

   const WishPage = page("/", {
   	prerendered: true,
   	state: { text: "" },
   	title: "Make a wish",
   	view: (h, { set, text, title }) =>
   		h.main(
   			h.h1(title),
   			Input(h, "Your wish").value(text).on("input", ({ value }) => set({ text: value })),
   			checksSession(Button(h, "Try it", { onDone: set({ text: "" }), runs: send(saveWish, { text }) })),
   		),
   	who: "anybody",
   });
   ```

   [`checksSession`](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) tells the compiler that you thought of visitors, because `wishes.save` needs somebody signed in. Such a page has to be [`prerendered: true`](https://github.com/ShivaeDev/platform/tree/main/packages/client#a-page-that-is-there-before-javascript): only that one stays open, with the text and with what a refusal says. Every other page is made anew when the visitor becomes a guest. A React screen runs `auth.actions.startGuest`, like `auth.actions.signIn`.

   A guest who presses again stays the guest they are, and a member stays signed in as themselves. One address starts five guests an hour.

With `auth` and `jobs` in the description, the framework erases every hour the guests who came a day ago, and with them [all they own](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md). An app without jobs runs `eraseOldGuests(AppAuth)` from `@shivaedev/identity/server/better-auth/eraseOldGuests.ts` itself.

A guest cannot [connect a program](https://github.com/ShivaeDev/platform/tree/main/packages/mcp#add-it-to-the-app) such as Claude: the page says that this needs an account of their own, and the server refuses it. Guests get no mail, and the admin area leaves them out: its people, its sessions, its new people and what is used. A number that you [count yourself](https://github.com/ShivaeDev/platform/tree/main/packages/admin#count-what-people-use) includes them, so `countUsage("Demos started", 1)` in `prepareGuest` tells you how many came.

## Give the guest somebody to meet

An app in which people work together needs more than one person. `createGuest` of `UserProvisioning` makes them, and `asUser` does something as one of them:

```ts
import { asUser } from "@shivaedev/identity/server/asUser.ts";
import { UserProvisioning } from "@shivaedev/identity/server/UserProvisioning.ts";

const nora = yield* (yield* UserProvisioning).createGuest("Nora");
yield* writeNote("Milk and bread").pipe(asUser({ ...nora, permissions: [], role: Guest.name }));
```

Provide `UserProvisioning` with `mountedUserProvisioning(AppAuth)`. Nobody can sign in as these people, and they leave after a day like every guest.
