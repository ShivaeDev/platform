# @shivaedev/account

Everything about an account in an app on [Effect UI](https://effect.website), ready made: the pages to sign in, sign up and choose a new password, the page behind the link of a confirmation mail, and the parts of the page where somebody changes their name, email address and password, adds a Google account, takes their data along and deletes their account.

```ts
import { Route } from "effect/ui";
import { AccountSection } from "@shivaedev/account/AccountSection.ts";
import { accountPages } from "@shivaedev/account/accountPages.ts";
import { accountRoutes } from "@shivaedev/account/accountRoutes.ts";
import { DataSection } from "@shivaedev/account/DataSection.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";

const { client } = connect({ account: Account });

const AppRoute = Route.union({
	...accountRoutes,
	AccountPage: Route.make("/account"),
	MissingPage: Route.make("/*"),
});

const WARNING = "Your account and all your notes are removed for good. This cannot be undone.";

const AccountPage = page("/account", {
	title: "Your account",
	view: (h, { title }) => h.main(h.h1(title), AccountSection(h), DataSection(h, { warning: WARNING })),
	who: "signedIn",
});

const MissingPage = page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" });

export const app = sessionApp(AppRoute, {
	auth: makeAuth(),
	client,
	pages: { ...accountPages(AppRoute), AccountPage, MissingPage },
});
```

The server decides which ways to sign in and which rows people see, so there is no option to hide one. `warning` is what somebody reads before they delete their account, so name there what goes with it and what others keep: "Your membership and your photos are removed for good. Expenses stay with your household, without your name." Somebody who waits for them, such as a teacher whose pupil had booked, hears of it only when you [write to them](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/personal-data.md#hand-over-what-others-still-need).

The server needs identity's [ready account module](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages) and, for the links, [its mails](https://github.com/ShivaeDev/platform/tree/main/packages/email#send-better-auths-emails).

## The pages of somebody who is signed out

`accountPages` makes a page for each of these routes that your app has, and the server decides how people sign in:

| Your app                                                                                                                          | List                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| lets everybody join                                                                                                               | `...accountRoutes`                                                       |
| has passwords, and nobody signs up here                                                                                           | `SignIn` and `ResetPassword`, and `ConfirmEmail` for an `AccountSection` |
| has only providers such as GitHub                                                                                                 | `SignIn: accountRoutes.SignIn`                                           |
| [mails codes](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/sign-in-with-a-code.md) and has no passwords | `SignIn`, and `ConfirmEmail` for an `AccountSection`                     |

**An app without `SignUp` still takes a stranger who presses a provider's button, until you write [`signUp: false`](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md) in `defineAuth`.**

A page that friends are invited to says `who: "invited"` instead of `"signedIn"`. A visitor then comes to `/sign-up` first, not to `/sign-in`.

To give the pages your look, hand `accountPages` one function that draws all of them:

```ts
import type { Html } from "effect/ui/html";
import type { SignedOutScreen } from "@shivaedev/account/SignedOutScreen.ts";

function SignedOut<M>(h: Html.H<M>, { content, page, returnTo, title }: SignedOutScreen) {
	const invited = (page === "SignIn" || page === "SignUp") && returnTo.startsWith("/join/");
	return h.main.class("signed-out").children(h.h1(invited ? "You’re invited." : title), invited && h.p("Two of you share one list."), content);
}

// among the pages
...accountPages(AppRoute, SignedOut),
```

`content` is everything below the heading. `returnTo` is the address that the person asked for before they had to sign in, and `page` says what stands there now, such as `"SignUp"` and then `"SignUpSent"`.

To replace a single page, write your own below the spread: `SignIn: MySignInPage`, which says `who: "signedOut"`.

## The menu and the account page

`UnconfirmedNote(h)` asks somebody to confirm their address and shows nothing once they have. `AccountSection` asks the same, so this is for the menu, to ask on every other page.

`TimeZoneNote(h)` is for an app that [keeps the time zone of each person](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md). When their device is in another one, it offers to use that. Give `connect` the `AccountPreferences` contract beside `Account`, and put the note on the account page or above the days.

`Button(h, "Sign out", { runs: SignOut.make() })` signs somebody out. `SignOut` comes from `@shivaedev/client/ui/SignOut.ts`.

An app where people change nothing but their password shows that row alone instead of an `AccountSection`:

```ts
import { PasswordRow } from "@shivaedev/account/PasswordRow.ts";
import { List } from "@shivaedev/kit/List.ts";

List(h, "Your sign-in").children(PasswordRow(h));
```

A link to your account page that ends with `#delete-account` opens the dialog to delete the account. Google Play asks for a page that leads there.

[A guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) sees neither `AccountSection` nor `DataSection`. They count as signed in, so `/sign-up` sends them away until they have signed out.
