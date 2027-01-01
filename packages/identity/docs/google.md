# Sign in with Google

Name the provider once. A new app has done so:

```ts
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";

export const AppAuth = defineAuth({
	options: { emailAndPassword: { enabled: true } },
	providers: ["google"],
});
```

The pages of [`account`](https://github.com/ShivaeDev/platform/tree/main/packages/account#readme) then show the button as soon as the server has the keys. In React it is [`SignInWays`](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md#sign-in-with-google). There is no migration to write, and nobody needs the keys to work on the app.

## Get the keys

All of this is in the [Google Cloud console](https://console.cloud.google.com/auth/overview).

1. Make a project for the app, or choose the one you have, and press "Get started". It asks for the app's name, an address for questions, and who may use it: "External" is everybody with a Google account.
2. Under "Data Access", add the scopes `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`.
3. Under "Clients", create one of the type "Web application". Its authorized redirect URI is your `PUBLIC_URL` with `/api/auth/callback/google` behind it, such as `https://notes.example.com/api/auth/callback/google`. To try it with `pnpm dev`, add `http://127.0.0.1:5173/api/auth/callback/google` too. A changed URI can take some hours to work.
4. **Copy the secret at once, because Google shows it only this time.** If it is lost, add a new one to the client.
5. Set `GOOGLE_SIGN_IN_CLIENT_ID` and `GOOGLE_SIGN_IN_CLIENT_SECRET` on the web server, and start it again.
6. Under "Audience", publish the app, and ask under "Verification Center" for its name to be shown to people who sign in.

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

The third row keeps an account safe from whoever signs up with somebody else's address and waits for them to come. The owner of the address gets the account with "Forgot your password?", which ends every other way into it.

[A list of who may sign in](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md) counts for Google too, as `google:` and the number of the Google account.
