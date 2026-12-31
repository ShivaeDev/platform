# @shivaedev/account

The account page of an app on [Effect UI](https://effect.website), ready made. A person changes their name, email address and password there, adds and removes a Google account, takes their data along and deletes their account.

```ts
import { Html } from "effect/ui/html";
import { accountSections } from "@shivaedev/account/accountSections.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";

export const auth = makeAuth();
export const { api, client } = connect({ account: Account });

const { AccountSection, DataSection } = accountSections({
	account: api.account,
	auth,
	goes: "Your account and all your notes are removed for good. This cannot be undone.",
});

export function AccountPage<M>(h: Html.H<M>) {
	return h.main(h.h1("Your account"), AccountSection(h, {}), DataSection(h, {}));
}
```

`goes` is what somebody reads before they delete their account. List the page among [the pages of `sessionApp`](https://github.com/ShivaeDev/platform/tree/main/packages/client#open-an-app-on-effect-ui) as `Account: signedIn(AccountPage)`. The server needs identity's [ready account module](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages).

## What a person finds there

Each line of the page opens a dialog.

| The person                            | They see                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| has a password                        | Name, email, password, and a line for each provider that the server offers                                    |
| has not confirmed their address       | A note with the button that sends the link again. They can add a provider's account once they have confirmed. |
| came with Google alone                | A line that sends them a link to set a password, if the server has `sendResetPassword`                        |
| has one way to sign in                | That it is the only one, so it stays                                                                          |
| deletes an account without a password | A field for their address. They sign in again first if the last time is more than a day ago.                  |
| is [a guest][guests]                  | Neither part. If a guest can get an account in your app, show the way to it on the page.                      |

After the deletion they are on `/`, where a notice says that everything is gone.

A line is missing when `auth.actions` lacks its action. Give `accountSections` an `auth` without `changeEmail`, for example, and nobody changes their address.

[guests]: https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md

## Sign in with Google

`signInWays` draws a button for each provider that the server offers. Put it below the form on the pages where somebody signs in or signs up:

```ts
import { signInWays } from "@shivaedev/account/signInWays.ts";

const SignInWays = signInWays(auth);

// in the view of the page
SignInWays(h, {});
```

It says which way was used last in this browser, and why a provider's account was turned away. The person lands on the page they wanted before they had to sign in. Without [Google's keys on the server](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md) it draws nothing.

## Confirm the email address

The links in [identity's mails about an address](https://github.com/ShivaeDev/platform/tree/main/packages/email#send-better-auths-emails) lead to `/confirm-email`. Add the page to the pages of `sessionApp`:

```ts
import { confirmEmail } from "@shivaedev/account/confirmEmail.ts";

const ConfirmEmail = confirmEmail(auth);

// among the routes
ConfirmEmail: Route.make("/confirm-email"),

// among the pages
ConfirmEmail: anybody((h) => h.main(ConfirmEmail(h, {}))),
```

| The person                                | They see                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| confirms their address                    | The page where they asked for the mail, with the notice "Email confirmed"                    |
| approves a change at their old address    | That the next link waits at the new address                                                  |
| opens a link of somebody else's account   | That the link is for another account. They stay in their own.                                |
| opens a link that was used or is too old  | That it no longer works. Whoever is signed in and not confirmed can ask for a new one there. |
| opens it while the server does not answer | That the link still works, and Try again                                                     |

## Give it your look

The page is made of the controls of [`@shivaedev/kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#set-it-up), so it takes the colors that your page gives them.

## Install

```sh
pnpm add @shivaedev/account @shivaedev/client @shivaedev/identity @shivaedev/kit better-auth effect
```
