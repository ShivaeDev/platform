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

The parts find `auth` and the contract in the running app, so you hand them nothing else. What the server offers decides what they show. `warning` is what somebody reads before they delete their account.

The server needs identity's [ready account module](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages) and, for the links, [its mails](https://github.com/ShivaeDev/platform/tree/main/packages/email#send-better-auths-emails).

## The pages of somebody who is signed out

`accountPages` makes a page for each of these routes that your app has, and the server decides how people sign in:

| Your app                                | List                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------ |
| lets everybody join                     | `...accountRoutes`                                                       |
| has passwords, and nobody signs up here | `SignIn` and `ResetPassword`, and `ConfirmEmail` for an `AccountSection` |
| has only providers such as GitHub       | `SignIn: accountRoutes.SignIn`                                           |

They are at `/sign-in`, `/sign-up`, `/reset-password` and `/confirm-email`. Without a link from a mail, `/reset-password` asks for the address to send one to. Below the forms stands a button for each provider that the server offers. Whoever wanted another page first lands there after they have signed in, and everybody else lands on `/`.

An app without `SignUp` still takes a stranger who presses a provider's button, until [the server refuses them](https://github.com/ShivaeDev/platform/tree/main/packages/identity#decide-who-may-sign-in).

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

| It gets    | That is                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| `content`  | The form, the buttons, and the words about what just happened, such as where a mail went                |
| `page`     | What stands there now, such as `"SignUp"` and then `"SignUpSent"`. `SignedOutScreen.ts` lists them all. |
| `returnTo` | The address that the person asked for before they had to sign in, or `/`                                |
| `title`    | The heading, such as "Check your inbox". The window has it too, whatever you draw.                      |

To replace a single page, write your own below the spread: `SignIn: MySignInPage`, which says `who: "signedOut"`.

## The menu and the account page

`UnconfirmedNote(h)` asks somebody to confirm their address and shows nothing once they have. `AccountSection` contains it. Put it in the menu as well to ask on every other page.

`TimeZoneNote(h)` is for an app that [keeps the time zone of each person](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md). When their device is in another one, because they have moved or signed up on a computer with a wrong clock, it says so and has a button to use the new one. Otherwise it shows nothing. Give `connect` the `AccountPreferences` contract beside `Account`, and put the note on the account page or above the days.

`Button(h, "Sign out", { runs: SignOut.make() })` signs somebody out, and says so when that did not work. `SignOut` comes from `@shivaedev/client/ui/SignOut.ts`.

An app where people change nothing but their password shows that row alone instead of an `AccountSection`:

```ts
import { PasswordRow } from "@shivaedev/account/PasswordRow.ts";
import { List } from "@shivaedev/kit/List.ts";

List(h, "Your sign-in").children(PasswordRow(h));
```

A link to your account page that ends with `#delete-account` opens the dialog to delete the account. Google Play asks for a page that leads there: `h.a.attr("href", "/account#delete-account").children("Delete my account")`.

## What a person finds

| The person                            | They see                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| has a password                        | Name, email, password, and a row for each provider that the server offers                                     |
| has not confirmed their address       | A note with the button that sends the link again. They can add a provider's account once they have confirmed. |
| came with Google alone                | A row that sends them a link to set a password, if the server sends mails                                     |
| has one way to sign in                | That it is the only one, so it stays                                                                          |
| deletes an account without a password | A field for their address. They sign in again first if the last time is more than a day ago.                  |
| is [a guest][guests]                  | Neither section. A guest is signed in, so `/sign-up` sends them away until they have signed out.              |

After the deletion they are on `/`, where a notice says that everything is gone.

[guests]: https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md

## When it does not compile

| TypeScript says                                                            | Do this                                                                                           |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `Add ConfirmEmail from accountRoutes, because SignUp leads there`          | Add that route to `Route.union`                                                                   |
| `Take ResetPassword from accountRoutes, because links and mails lead to …` | Use the route from `accountRoutes`, because the server's mails have its address                   |
| `This page leads to /reset-password, and no route has that address`        | Add the route from `accountRoutes`. An `AccountSection` needs `ConfirmEmail` and `ResetPassword`. |
| `This page needs somebody who is signed in: give it who: "signedIn"`       | Do so. Visitors have no account to show.                                                          |
| `This page needs the contract identity.account: …`                         | Name it in `connect({ account: Account })`                                                        |
| `This page needs the auth that makeAuth() makes`                           | Hand `sessionApp` the auth of `makeAuth()`                                                        |

## Install

```sh
pnpm add @shivaedev/account @shivaedev/client @shivaedev/identity @shivaedev/kit better-auth effect
```
