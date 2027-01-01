# Put your app on Railway

This page takes an app made with `pnpm create @shivaedev/app` from your machine to a public address. Its `.railway/project.ts` already describes everything that runs there.

| Who        | What they do                                                                                                                                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The person | Makes a [Railway](https://railway.com) account, signs in once with `railway login`, and lets Railway read the app's GitHub repository. For mails later, a [Resend](https://resend.com) account with a domain of their own. |
| The agent  | Everything else on this page, with the [Railway CLI](https://docs.railway.com/guides/cli) 5.85.2 or newer. It shows the person the output of `railway config plan` before it applies it.                                   |

The app needs no mail to go online. Until it has a Resend account, people sign up and sign in, but nobody can reset a password.

## 1. Make the project

In the app's folder:

```sh
railway login
railway init
```

`railway init` makes an empty project. For one you have already, use `railway link`.

In Railway's dashboard, add an empty service with the name `web`, without a source, and generate a domain for it under Networking. You need the address in the next step.

## 2. Set the four values

Add these to the environment's shared variables:

| Variable             | Value                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | What `openssl rand -base64 32` prints. It protects every session.                                   |
| `PUBLIC_URL`         | The address from the first step, with `https://`.                                                   |
| `RESEND_API_KEY`     | Your key from Resend, or empty until you have one.                                                  |
| `EMAIL_FROM`         | A sender on your verified domain, such as `Accounts <accounts@example.com>`, or empty like the key. |

Set all four before you go on, because the description refers to them.

## 3. Apply the description

```sh
railway config plan
railway config apply
```

Railway chooses the region and the size of the database's disk. Read both from `railway config pull --json` and write them into `.railway/project.ts`:

```ts
volume: volume("postgres-volume", { region: "europe-west4-drams3a", sizeMB: 50_000 }),
```

Without them the next `plan` wants to clear both, and calls that destructive.

**Railway does not read the description when you push.** After you change a file in `.railway`, run both commands again. The description is complete, so `plan` lists what is missing from it as a removal. Read that part before you confirm.

## 4. Connect the code

In the source settings of `web` and of `worker`, connect your GitHub repository, then deploy both. From now on every push deploys both.

Do not give the worker a watch path. A push that skips the worker leaves its jobs waiting, because the old worker has stepped aside for a new one that never comes.

## 5. Look at it

Open the address, create an account and add a note. When the number of its words appears, the web server, the database and the worker all work. Failures and traces of all of them are on the project's Traces page.

## What a push must leave working

Railway builds the new version, migrates the database, starts the new worker and then the new web server. If the migration fails, the deployment stops there and the old version keeps serving.

**The old version serves on the new tables until the new one answers.** A migration must therefore leave the old version working: add a column in one push, and remove the old one in a later push.

A job that is still running after 65 seconds is interrupted and tried again on the new version. [Stop and replace a worker](https://github.com/ShivaeDev/platform/blob/main/packages/jobs/docs/stopping.md) says how to write one that takes longer.

## On another host

The app is two Node processes, `node src/server/main.ts start` and `node src/server/main.ts worker`, after `pnpm build` and `pnpm migrate`. [Deploy an app](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md) says which settings they need, what your proxy must send and how a release takes over. If your own certificate authority signed the database's certificate, start every process with `NODE_EXTRA_CA_CERTS=/path/to/ca.pem`.
