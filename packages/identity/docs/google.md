# Sign in with Google

People press "Continue with Google" on your sign-in page, and need no password. You name the provider once, give the server two keys, and place one component. An app from create-app has the first and the last already.

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const AppAuth = defineAuth({
	options: { emailAndPassword: { enabled: true } },
	providers: ["google"],
});
```

On Effect UI, the pages of [`account`](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme) show the button and let people add and remove Google. On a sign-in page in React, [`SignInWays`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#sign-in-with-google) shows the button. React's [account page](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#the-account-page) lets people add and remove Google by itself. There is no migration to write.

Without the keys the app runs as before and shows nothing about Google. So nobody needs them to work on the app.

## Get the keys

All of this is in the [Google Cloud console](https://console.cloud.google.com/auth/overview), and costs nothing.

1. Make a project for the app, or choose the one you have, and press "Get started". It asks for the app's name, an address for questions, and who may use it: "External" is everybody with a Google account.
2. Under "Data Access", add the scopes `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. The app asks for no others.
3. Under "Clients", create one of the type "Web application". Its authorized redirect URI is your `PUBLIC_URL` with `/api/auth/callback/google` behind it, such as `https://notes.example.com/api/auth/callback/google`. To try it with `pnpm dev`, add `http://127.0.0.1:5173/api/auth/callback/google` too. A changed URI can take some hours to work.
4. **Copy the secret at once, because Google shows it only this time.** If it is lost, add a new one to the client.
5. Set `GOOGLE_SIGN_IN_CLIENT_ID` and `GOOGLE_SIGN_IN_CLIENT_SECRET` on the web server, and start it again.
6. Under "Audience", publish the app. Google shows the app's name to people who sign in only after it has verified the app, which you ask for under "Verification Center".

On Railway, add both as shared variables first. Then hand them to `web` in `.railway/project.ts`, and plan and apply again:

```ts
"GOOGLE_SIGN_IN_CLIENT_ID": ctx.shared.GOOGLE_SIGN_IN_CLIENT_ID,
"GOOGLE_SIGN_IN_CLIENT_SECRET": ctx.shared.GOOGLE_SIGN_IN_CLIENT_SECRET,
```

## Which account somebody reaches

| Somebody comes from Google, and                              | They                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| nobody has their address here                                | get a new account, with the address confirmed                             |
| an account has the address, and it was confirmed             | reach that account. Both ways lead there from now on                      |
| an account has the address, and **nobody ever confirmed it** | are turned away, and read that they have to confirm the address first     |
| they added this Google account on the account page           | reach the account they added it to, also when the addresses are different |

The third row keeps an account safe from whoever signs up with somebody else's address and waits for them to come.

On the account page, adding Google takes the password and a confirmed address. Removing the last way to sign in is refused.

Somebody without a password can have a link sent that sets one. To delete the account or to add another Google account, they must have signed in within the last day. If not, the page asks them to sign in with Google again and brings them back to the same place. To delete, they also type their address. Better Auth's `session.freshAge` in `options` sets another time, in seconds.

[A list of who may sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md) counts for Google too, as `google:` and the number of the Google account.

The app from [`@shivaedev/native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) shows the same buttons, with the same keys and nothing more to write. Google opens in the phone's browser and leads back into the app, which alone gets the login.
