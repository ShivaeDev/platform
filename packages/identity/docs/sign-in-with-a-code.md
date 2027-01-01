# Sign in with a code from a mail

Somebody who opens your app twice a year has forgotten their password. With `codes: true` they type their address, get six digits by mail, and are in.

```ts
export const AppAuth = defineAuth({
	codes: true,
	defaultRole: User.name,
	options: {},
	providers: ["google"],
	roles: AppAccess,
});
```

An address that is new here gets an account once its owner has typed the code and said their name.

The mount needs the mails. Without them it does not compile.

```ts
const AuthEmails = authEmailQueue();

export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth, { emails: yield* AuthEmails.emails });
	return { routes, sessions };
});
```

Two pages are enough, so leave `SignUp` and `ResetPassword` out of the routes. With `ResetPassword` the page shows a field for a password until the server has answered that nobody has one.

```ts
const { ConfirmEmail, SignIn } = accountRoutes;
export const AppRoute = Route.union({ ConfirmEmail, SignIn /* the app's own */ });
```

The ready pages of `react` have no step for a code. There only Google would be left, so use the pages of `account`.

## An app for members only

```ts
defineAuth({ codes: true, signUp: false, … })
```

Nobody makes an account by themselves, with a code or with Google. Who has an account gets in with both. The page tells nobody whether an address has one.

Make yourself the owner with `ADMIN_EMAIL=you@example.com pnpm admin:create`, which asks for no password. Then [add everybody else](who-may-sign-in.md#let-nobody-sign-up).

Does your app keep its own list of members? Then refuse in [a rule of your own](who-may-sign-in.md#ask-a-rule-of-your-own). The person reads your `message`, after they have shown with the code that the address is theirs.

## What holds

- A code works once, for 10 minutes, for three tries, and only on the page that asked for it. The same browser finds it again when it closed the page. What somebody else asks or guesses with the same address does not end it.
- Whoever asks gets in with the code from that mail. So nobody may read out a code, and the mail says so. It also names the address of your app, because a copy of your page can pass a code on.
- Your mail account is the front door. While no mail goes out, nobody signs in. Resend's free plan stops at 100 mails a day, and where everybody may sign up, one stranger can use those up in four hours.
- An address gets thirty codes at once, ten of them from one network, and as many again over a day. So a stranger has about one chance in ten thousand a day, with however many networks. Who keeps at it for a whole year has about 3 in 100, and that person gets thirty mails on each of those days. The browsers where its owner has signed in with a code have ten of their own, so nobody shuts them out there. Any other browser becomes one of these with a link, which goes out with the last code. Who signs in with Google needs no code.
- One network asks 30 times and tries 100 times an hour. `pnpm dev` does not count the codes of an address.
- The sign-in stores a digest that nobody can turn back into the code. The job of the mail holds the code itself, as it holds the link of any other mail, so whoever reads your database can sign in as anybody. The code, its count and its mail are stored together or not at all.
- With their first code, the owner of an address gets their account for themselves. Did somebody else make it with that address, or has it a password from before? Then sessions, phones, programs, links and linked providers from before end. What was written there stays.
- A guest puts no address on their account, which goes after a day. They sign out of it and get one of their own with a code.
- Deleting the account, a new address and another provider take a sign-in of the last day. The dialog sends a code for it.

## When somebody cannot get in

| They say                             | Look at                                                                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "No mail came"                       | The Jobs page, `Email auth emails`. A failed job names the reason. Without one the mail went out: look for it in the spam folder, and at your mail company                                                   |
| The same, with `signUp: false`       | The People page. Somebody who is not there gets no mail, and the page does not tell them                                                                                                                     |
| "That code no longer works"          | It was older than 10 minutes, tried three times, used, or asked for in another browser. They ask for another one                                                                                             |
| "We sent many codes to this address" | Open the link from the mail "More codes for …" in that browser, and ask again. Without that mail, delete `identity:code:<address>` and what begins with `identity:code:<address>:` from `rate_limit_windows` |
| Nobody gets in, and you neither      | The log of the worker, which says why a mail failed. `The queue refused a mail for signing in` in the log of the web server means that no job was made                                                       |

When no mail leaves, your own code is in its job. Ask for one on the sign-in page, and read it in the database:

```sql
select data -> 'payload' ->> 'code' from pgboss.job
where name = 'email.auth-emails' and data -> 'payload' ->> 'to' = 'you@example.com'
order by created_on desc limit 1;
```

Jobs that failed can run again once the mails work. Leave those with codes alone, because the codes have ended.

## Move an app from passwords to codes

Everybody keeps their account, and whoever is signed in stays so until their first code. From now on the mail is the only way in beside Google, so look at two things while passwords still work:

1. **Do your mails arrive?** Ask for a new password on the live app, for the owner's account too.
2. **Who never confirmed their address?** A wrong one gets no code, and its owner can correct it only while they have a password.

   ```sql
   select email from "user" where not "emailVerified" and email not like '%.invalid';
   ```

   `UnconfirmedNote` from `account` asks them on every page. Later only you can help, by correcting `email` in that table.

Then change the app:

1. Write `codes: true` in place of `emailAndPassword` and `emailVerification`. An app with `username()` keeps its passwords, because a username needs one.
2. Take `SignUp` and `ResetPassword` out of the routes, and the links to them out of your pages. Did you hand out links to `/sign-up`? Then keep `SignUp`: that page asks for the code as well.
3. Take the passwords out of `src/server/seed.ts`. Delete the stories about signing up and a forgotten password. In the one about a deleted account, somebody who has just signed in types their address where the password was: `enter({ label: "Enter alice@app.test" }, "alice@app.test")`.

**An app on phones needs a version with these pages first.** Update platform, release the app to the stores with passwords as they are, and write `codes: true` once people have it. An older version cannot sign anybody in; who is signed in there stays so. With page updates the phones take the new page by themselves.

What people notice:

- A page that was open during the deploy says that signing in has changed and asks for a reload. A link to choose a new password, sent in the hour before, leads nowhere.
- The first code of somebody who had a password signs them out everywhere else, and they connect Google and their AI client again. Somebody else may have set that password, and this is what takes the account back from them. What was made there stays.

## Back to passwords

Undo these steps. Who has not used a code since opens their account with the password from before. Everybody else has none: they press "Forgot your password?" and choose one. So the app needs the page `ResetPassword` and its mails.

## In a test

`emailCode` from `@shivaedev/test-kits/email/code.ts` reads the code from a mail. In the starter's kit `emailedLinks.ts`, this verb takes the place of `opensEmailedLink`:

```ts
typesEmailedCode: Effect.fn("EmailedCodes.typesEmailedCode")(function* () {
	story.tell("the code from the email is typed");
	yield* engine.worker.jobs.runUntilIdle();
	yield* screen.enter({ label: "Code" }, yield* emailCode(yield* engine.mail.nextEmail));
}),
```

The story presses "Send me a code" before it, on a page that is then called "Enter your code", and "Continue" after it. With `signUp: false` a stranger sees that page too, so prove that no mail went out: run the jobs, and `yield* engine.mail.emails()` is empty. `pnpm dev` prints the mail, with the code in its subject. `browser-check --as` signs in with a password, so it cannot open the pages of such an app for a person.
