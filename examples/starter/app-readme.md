# {{appName}}

An app on the [ShivaeDev Platform](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/README.md): people sign in, PostgreSQL keeps their data, and a worker sends the mails. It starts with notes as an example, unless you made it with `--minimal`.

## Run it

You need Node 24 or newer, pnpm, and Docker or a PostgreSQL 18 on port 55432.

```sh
pnpm run setup
pnpm dev
```

Open `http://127.0.0.1:5173` and create an account. Mails are printed in the terminal, so you find the links there.

`create-app` wrote your `.env.local`, and it stays out of Git. After cloning the app somewhere else, copy `.env.example` to `.env.local` and replace `BETTER_AUTH_SECRET` with the output of `openssl rand -base64 32`.

| Command                                            | What it does                                                                                                                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:seed`                                     | Makes a demo owner and a demo user, both named in `src/server/seed.ts`                                                                                                          |
| `pnpm db:setup --fresh`                            | Empties the development database. Stop `pnpm dev` first.                                                                                                                        |
| `pnpm test`                                        | Runs the stories on their own PostgreSQL databases                                                                                                                              |
| `pnpm format`                                      | Formats the code and applies fixes                                                                                                                                              |
| `pnpm ready`                                       | Runs everything that CI runs                                                                                                                                                    |
| `pnpm browser-check --page / --as owner@demo.test` | [Pictures](https://github.com/ShivaeDev/platform/tree/main/packages/browser-check#readme) of the running app as a phone and as a computer, and what looks different than before |

## Make it yours

[Your first app](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/quickstart.md) changes the notes and says where things are. [Add a feature](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/add-a-feature.md) builds a module of your own.

- **The name, colours and icon of your mails** are in [`src/server/mailLook.ts`](src/server/mailLook.ts) and `public/app-icon.png`.
- **The icon of a phone app**, if you make one with [Native](https://github.com/ShivaeDev/platform/tree/main/packages/native), is `native/icon.png` and `native/mark.png`.
- **The public pages** are in [`src/client/marketing`](src/client/marketing), and their words are placeholders. `who: "anybody"` makes a page public, and `prerendered: true` lets the build write it as finished HTML.
- **The menu** is in [`src/client/MainMenu.ts`](src/client/MainMenu.ts), and the frame around every page in `src/client/Shell.ts`.
- **The colours of the screens** are in `src/client/main.css`.
- **The title and the first outline of the page** are in `index.html`.
- **Who may do what** is in `src/roles`, one file for each role.
- **How people sign in** is in [`src/server/AppAuth.ts`](src/server/AppAuth.ts). The Google button shows once the web server has [its two settings](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md). Some other changes there need [a migration](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later), and a story fails until it exists.

To remove the notes, delete `src/modules/notes`, the link to them in `src/client/MainMenu.ts`, and the `ReadStatistics` permission in `src` with its two mentions in `src/roles`. Then run `pnpm install` and `pnpm ready`.

## Administer it

Make the first owner after `pnpm migrate`:

```sh
ADMIN_EMAIL=operator@example.com ADMIN_PASSWORD='a-long-unique-password' pnpm admin:create
```

Sign in and open `/admin`. It has the people, errors, jobs and sessions of the app, and you can [add pages of your own](https://github.com/ShivaeDev/platform/tree/main/packages/admin#add-a-page-of-your-own).

## Deploy it

[Put your app on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md) goes through the first deploy. `.railway/railway.ts` describes the services, and they need these shared variables:

| Shared variable      | Used by     | Value                                                                     |
| -------------------- | ----------- | ------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | web         | The output of `openssl rand -base64 32`                                   |
| `EMAIL_FROM`         | worker      | A sender on your Resend domain, such as `Accounts <accounts@example.com>` |
| `PUBLIC_URL`         | web, worker | The address that people open, such as `https://app.example.com`           |
| `RESEND_API_KEY`     | worker      | Your Resend API key                                                       |

A process that misses one stops at its start and names it. On another host, run `pnpm build`, `pnpm migrate`, `node src/server/main.ts start` and `node src/server/main.ts worker`, with the settings from [Deploy an app](https://github.com/ShivaeDev/platform/blob/main/packages/server/docs/deploying.md).

## Keep it up to date

Commit your work, then take the newest packages and what has changed in new apps since:

```sh
pnpm dlx @shivaedev/create-app@latest update
```

Your edits and deletions stay. Resolve the conflicts that it lists, look at the changes and commit them.

A new version can bring new Quality rules. Repair what they find. `pnpm baseline write` records what you cannot repair now, and `pnpm baseline prune` removes what you repaired since. See [Start with old debt](https://github.com/ShivaeDev/platform/tree/main/packages/quality#start-with-old-debt).
