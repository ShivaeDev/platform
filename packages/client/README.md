# @shivaedev/client

What an app does in the browser before it draws anything: it knows who is signed in, asks the host again after the phone was locked, and says in plain words why a call failed. [`@shivaedev/react`](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme) stands on it, so an app with React screens uses most of it without noticing.

```ts
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";

export const auth = makeAuth();
```

`auth.session` is the session as an atom, and `auth.actions` has everything a person can do with their account: `signIn`, `signUp`, `signOut` and the changes of name, email and password.

## Know who is signed in

`auth.session.atom` holds the session, or `null` when nobody is signed in. While the check has no answer it keeps trying, and the atom reads as waiting. A failed check never signs anybody out.

| What happens                       | The atom                                                     |
| ---------------------------------- | ------------------------------------------------------------ |
| The app opens without a connection | The session of the last visit, waiting                       |
| The person comes back to the app   | The same session, waiting, until the host has answered again |
| They signed out on another device  | `null`, once the host has answered                           |

## Use a sign-in of your own

`authSession` from `@shivaedev/client/authSession.ts` does the same for any Effect that reads a session, so an app without Better Auth keeps the retries and the memory:

```ts
import { authSession } from "@shivaedev/client/authSession.ts";

export const session = authSession(readSession);
```

`readSession` succeeds with the session or with `null`. It fails only when it could not find out.

## Install

```sh
pnpm add @shivaedev/client effect better-auth
```

Leave `better-auth` out when you bring a sign-in of your own.
