# The session

Who is signed in decides what the app shows and which connection it uses. An app from create-app has everything on this page in `src/client/adapters/auth.ts`, `src/client/App.tsx` and `src/client/accountModule.tsx`.

## Know who is signed in

`authSession` keeps the session in an atom. It asks the server when the app starts, when she comes back to the tab and when the server refuses a request, and tries again by itself when the server does not answer:

```ts
import { createAuthClient } from "better-auth/react";
import * as Atom from "effect/reactivity/Atom";
import { accountClient } from "@shivaedev/identity/client/account.ts";
import { authSession as readSession } from "@shivaedev/identity/client/adapters/authSession.ts";
import { authSession } from "@shivaedev/react/client/authSession.ts";

const client = createAuthClient({ baseURL: window.location.origin });

export const session = authSession(readSession((signal) => client.getSession({ fetchOptions: { signal } })));

const account = accountClient(client);

export const actions = { ...account, signOut: Atom.fn<void>()(() => account.signOut.run({})) };
export type AuthActions = typeof actions;
```

`SessionApp` takes `actions` as its `auth`. Every component below it, signed in or not, gets them with `useAuth()` from `@shivaedev/react/client/useAuth.ts`, so nothing passes them down. Their type is the one that your app [tells TypeScript once](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app).

The next start shows her app at once and checks the session meanwhile. A sign-out removes the session and the stored answers from her browser together. The [identity guide](https://github.com/ShivaeDev/platform/tree/main/packages/identity#start-from-the-last-session) says what stays on her device.

A command that changes her account, such as a new name, ends with `Effect.andThen(session.refresh)`, so the app shows the change.

## Sign in

The page is at `/sign-in`, in one of your modules. When the sign-in has worked, call `useSessionRecheck()`. The app finds the session and takes her to the page that she wanted:

```tsx
import { Redacted } from "effect";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useSessionRecheck } from "@shivaedev/react/client/sessionBoundary.ts";
import { useAuth } from "@shivaedev/react/client/useAuth.ts";

function SignIn() {
	const recheck = useSessionRecheck();
	const signIn = useCreate(useAuth().signIn, { initialValues: { email: "", password: Redacted.make("") }, onSuccess: recheck });
	const email = useField(signIn.form, "email");
	const password = useField(signIn.form, "password");
	return (
		<form onSubmit={signIn.save}>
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

## Sign out

Use `useSignOut()` from `@shivaedev/react/client/adapters/useSignOut.ts` and not `useAction`. She lands on the home page, and the next sign-in does not take somebody else to the page that she left.

A request that ends the session in another way, such as deleting the account, goes through `useLeaveSession()` from the same file. `leaving` can also say goodbye on the page where she lands:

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

Call `recheck` when it has worked, as after a sign-in.

## A screen without SessionApp

An app with a router of its own puts its screens into a `SessionBoundary`. It makes one client for each person and throws away everything of the previous one:

```tsx
import { SessionBoundary } from "@shivaedev/react/client/sessionBoundary.ts";
import { ConnectionProvider } from "@shivaedev/react/client/useConnectionStatus.ts";

<SessionBoundary
	connect={() => makeClient({ notes: Notes })}
	identify={(current) => current.user.id}
	recheck={session.refresh}
	session={current}
	signedOut={<SignInScreen />}
>
	{(client) => (
		<ConnectionProvider client={client}>
			<NotesScreen />
		</ConnectionProvider>
	)}
</SessionBoundary>;
```

It takes `warm` as well. Mount a `NoticeHost` inside it. Such an app checks who may open a page by itself. `useSignOut()` needs `SessionApp`, so here an action of your own signs her out and calls `useSessionRecheck()` when it has worked.

A story or a tool that already has a connection builds the router of `SessionApp` with `sessionRouter` from `@shivaedev/react/client/sessionRouter.ts`. A screen that calls `useAuth()` needs `SessionApp` around it.
