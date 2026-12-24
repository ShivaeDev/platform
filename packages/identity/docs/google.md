# Sign in with Google

People press "Continue with Google" on your sign-in page, and need no password. You name the provider once, give the server two keys, and place one component. An app from create-app has the first and the last already.

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const AppAuth = defineAuth({
	options: { emailAndPassword: { enabled: true } },
	providers: ["google"],
});
```

On the sign-in page, [`SignInWays`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#sign-in-with-google) shows the button. The [account page](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#the-account-page) lets people add and remove Google by itself. There is no migration to write.

Without the keys the app runs as before and shows nothing about Google. So nobody needs them to work on the app.

## Get the keys

All of this is in the [Google Cloud console](https://console.cloud.google.com/auth/overview), and costs nothing.

1. Make a project for the app, or choose the one you have.
2. Under "Google Auth Platform", fill in the page on which people agree: the app's name, an address for questions, and "External" for who may use it.
3. Under "Data Access", add the scopes `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. The app asks for no others.
4. Under "Clients", create one of the type "Web application". Its authorized redirect URI is your `PUBLIC_URL` with `/api/auth/callback/google` behind it, such as `https://notes.example.com/api/auth/callback/google`. To try it with `pnpm dev`, add `http://127.0.0.1:5173/api/auth/callback/google` too.
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the web server to what Google shows, and start it again.
6. Under "Audience", publish the app. Until then only the test users that you list there can sign in.

On Railway, add both as shared variables first. Then hand them to `web` in `.railway/project.ts`, and plan and apply again:

```ts
"GOOGLE_CLIENT_ID": ctx.shared.GOOGLE_CLIENT_ID,
"GOOGLE_CLIENT_SECRET": ctx.shared.GOOGLE_CLIENT_SECRET,
```

## Which account somebody reaches

| Somebody comes from Google, and                              | They                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| nobody has their address here                                | get a new account, with the address confirmed                             |
| an account has the address, and it was confirmed             | reach that account. Both ways lead there from now on                      |
| an account has the address, and **nobody ever confirmed it** | are turned away, and read that they have to confirm the address first     |
| they added this Google account on the account page           | reach the account they added it to, also when the addresses are different |

The third row keeps an account safe from whoever signs up with somebody else's address and waits for them to come.

On the account page, adding Google takes the password, if there is one, and a confirmed address. Removing the last way to sign in is refused. Somebody without a password can have one sent to their address, and deletes the account by typing the address.

[A list of who may sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md) counts for Google too, as `google:` and the number of the Google account.

An installed phone app does not show the button. Google opens in a browser there, which cannot hand the sign-in back to the app.
