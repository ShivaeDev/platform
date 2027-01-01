# The session

Who is signed in decides what the app shows and which connection it uses. An app that was made with React has everything on this page in `src/client/main.tsx`, `src/client/App.tsx` and `src/client/accountModule.tsx`. On Effect UI, [`client`](https://github.com/ShivaeDev/platform/tree/main/packages/client#readme) holds the session and [`account`](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme) has the pages.

## Know who is signed in

`makeAuth` makes the session, the account actions and Better Auth's client in one call. It needs `better-auth` in your app. The session is an atom. It asks the server when the app starts, when she comes back to the tab and when the server refuses a request, and tries again by itself when the server does not answer:

```ts
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";

export const { actions, client, session } = makeAuth();
```

- `credential` is the login that an [installed app](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone) stores.
- `fetch` sends the requests in a story.

For a Better Auth plugin with calls of its own, such as a sign-in as a guest, make a client with `createAuthClient` beside it.

For sign-in with GitHub or another provider, add an action that calls the client:

```ts
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";
import { authAction } from "@shivaedev/client/authAction.ts";

const signInWithGitHub = authAction(
	authCall((_: undefined, signal) => client.signIn.social({ callbackURL: "/", fetchOptions: { signal }, provider: "github" })),
);
```

`SessionApp` takes `actions` as its `auth`. Every component below it, signed in or not, gets them with `useAuth()` from `@shivaedev/react/client/useAuth.ts`, so nothing passes them down. Their type is the one that your app [tells TypeScript once](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app).

The next start shows her app at once and checks the session meanwhile. A sign-out removes the session and the stored answers from her browser together. The [identity guide](https://github.com/ShivaeDev/platform/tree/main/packages/identity#start-from-the-last-session) says what stays on her device.

A command that changes her account, such as a new name, ends with `Effect.andThen(session.refresh)`, so the app shows the change.

## Sign in

The page is at `/sign-in`, in one of your modules. When the sign-in has worked, the app finds the session and takes her to the page that she wanted. `saving` stays true until then:

```tsx
import { Redacted } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";

function SignIn() {
	const signIn = useCreate(useAuth().signIn, { initialValues: { email: "", password: Redacted.make("") } });
	const email = useField(signIn.form, "email");
	const password = useField(signIn.form, "password");
	return (
		<form method="post" onSubmit={signIn.save}>
			<input aria-label="Email" onChange={(event) => email.onChange(event.target.value)} type="email" value={email.value} />
			<input aria-label="Password" onChange={(event) => password.onChange(event.target.value)} type="password" value={password.value} />
			<p role="alert">{email.error}</p>
			<button disabled={signIn.saving} type="submit">
				Sign in
			</button>
		</form>
	);
}
```

A wrong password shows as a notice. The identity guide lists [the other account pages and the codes of the refusals](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages).

She types her address once. A link to another signed-out page takes it along, and `useTypedEmail()` from `@shivaedev/react/client/useTypedEmail.ts` is the start of the field there. It never stands in the address bar:

```tsx
<Link state={{ typedEmail: email.value }} to="/forgot-password">
	Forgot your password?
</Link>;

const request = useCreate(useAuth().requestPasswordReset, { initialValues: { email: useTypedEmail() } });
```

## Sign in with Google

`SignInWays` goes below the form. It shows a button for each provider that the server offers, says which way was used last in this browser, and says why a provider's account was turned away:

```tsx
import { SignInWays } from "@shivaedev/react/client/SignInWays.ts";

<SignInWays returnTo="/" />;
```

`returnTo` is the page that she wanted. Without [Google's keys on the server](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md), it shows nothing.

## Confirm the email address

Every confirmation mail of [`authEmailQueue`](https://github.com/ShivaeDev/platform/tree/main/packages/email#send-better-auths-emails) opens `/confirm-email`. Add the page to your modules and give it the frame of your sign-in pages, a component that takes a `title`, a `description` and `children`:

```ts
import { confirmEmailPage } from "@shivaedev/react/client/confirmEmailPage.ts";

export const appModules = [...modules, confirmEmailPage({ frame: AuthPage })] as const;
```

It confirms the address, goes on to the `callbackURL` in the link, or to `/`, and shows the notice "Email confirmed" there. When she approves a change at her old address, the page says that the next link is at the new one. Where nobody is signed in, the page asks her to sign in first, unless she signed up in this browser. It leads to `/sign-in` with itself as `returnTo`. A link for another account than the one that is signed in changes nothing and says so. A spent link offers her a new one if she is signed in and not confirmed yet, and a server that does not answer offers another try.

## The account page

Two ready parts go on a page of your own for signed-in people:

```tsx
import { AccountSection } from "@shivaedev/react/client/AccountSection.ts";
import { DataSection } from "@shivaedev/react/client/DataSection.ts";

export function AccountScreen() {
	return (
		<main>
			<h1>Your account</h1>
			<AccountSection />
			<DataSection>Your account and all your notes are removed for good. This cannot be undone.</DataSection>
		</main>
	);
}
```

`AccountSection` changes her name and her email address, and sends the confirmation mail again while the address is not confirmed. Below that are her ways to sign in: she changes her password, or adds and removes a Google account. The last way stays. `DataSection` gives her a file with everything that is hers, and deletes the account. The text between its tags is what she reads before she enters her password. Somebody without a password enters their address instead, and signs in again first when the last time is more than a day ago. Each row opens a dialog in the colours of [the app's theme](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme).

They use the `actions` above and the [ready account module](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages) on the server. An app that leaves out one of the actions does not show its row. Somebody without a password can have one sent by mail, when the app's `emailAndPassword` options have `sendResetPassword`.

[A guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) sees neither part. If your app has a way for a guest to get an account, show it to them there: `<AccountSection forGuest={<KeepWhatYouMade />} />`.

## Sign out

Use `useSignOut()` from `@shivaedev/react/client/adapters/useSignOut.ts` and not `useAction`. She lands on the home page, and the next sign-in does not take somebody else to the page that she left.

What a module has to end while she is still signed in goes into its `beforeSignOut`. The sign-out runs it first, waits five seconds for it at most, and goes on when it fails:

```ts
export const trackingModule = clientModule({ tracking: Tracking }, ({ tracking }, { runtime }) => ({
	beforeSignOut: runtime.fn<void>()(() => tracking.stop.run({})),
}));
```

A request that ends the session in another way, such as a deletion on a page of your own, goes through `useLeaveSession()` from the same file. `leaving` can also say goodbye on the page where she lands:

```tsx
const account = useClient(Account);
const leaving = useLeaveSession();
const recheck = useSessionRecheck();
const remove = useCreate(
	{
		...account.delete,
		run: (input: { readonly password: Redacted.Redacted }) =>
			leaving(account.delete.run(input), { notice: { message: "Your account was deleted." } }),
	},
	{ initialValues: { password: Redacted.make("") } },
);
```

Call `recheck` when it has worked: the app then asks who is signed in.
