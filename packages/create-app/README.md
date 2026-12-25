# @shivaedev/create-app

Makes a new app on Platform with one command: sign-in, PostgreSQL, a worker, an admin area and a page of notes that you can change. It also adds modules to that app and brings it up to date later.

```sh
pnpm create @shivaedev/app my-app
```

```text
Created my-app.

Next steps:
  cd my-app
  pnpm dev
```

pnpm holds back versions that are younger than a day, so shortly after a release this makes an older app. `pnpm --config.minimum-release-age=0 create @shivaedev/app my-app` takes the newest.

## Create an app

The folder may have a parent path. Its last part becomes the name of the package, so write it in lowercase. It must be new or empty.

| Flag        | What it does                                                     |
| ----------- | ---------------------------------------------------------------- |
| `--minimal` | Leaves out the notes example. Later updates leave it out too.    |
| `--no-git`  | Makes no Git repository. Inside another one, it never makes one. |

The command writes `.env.local` with a new secret and the addresses of two local databases, installs everything, and commits the app. [Your first app](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md) goes on from there, and the README of the new app has its commands.

The app comes with a GitHub workflow that calls Platform's [`app-ci.yml`](https://github.com/ShivaeDev/platform/blob/main/.github/workflows/app-ci.yml), which runs `pnpm ready` against PostgreSQL. A push to `main` with exactly the files that a pull request's run passed with takes over that run's reports, so a merge costs no second run. You choose only its `runner`. Its `.railway/railway.ts` describes the [deployment on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md).

## Add a resource

In the app, run:

```sh
pnpm dlx @shivaedev/create-app resource bookmarks
pnpm format
```

It writes a module that works: a table whose rows belong to an account, a list and a form at `/bookmarks`, a link in the menu, and stories. `pnpm dev` finds it by its folder and applies its migration, and no file outside the folder changes. [Add a feature](https://github.com/ShivaeDev/platform/blob/main/docs/framework/add-a-feature.md) makes it into something of yours.

Stop `pnpm dev` before you run it if the table needs other columns. `pnpm dev` applies a migration as soon as it sees it, and one that has run never changes.

Use lowercase letters, digits and hyphens in the name. `reading-lists` makes the table `reading_lists` and the module `ReadingLists`. A file that exists is named and stays as it is.

When you change the fields, change `itemOf` and `titleOf` in `test-support/application.ts` too. They tell the stories what an item looks like.

The command uses the version in `.create-app.json`, so the files fit the packages that the app has.

## Take starter updates

Commit your work, then run in the app:

```sh
pnpm dlx @shivaedev/create-app@latest update
```

It raises the packages and merges what changed in the starter since your version. Your edits stay and what you deleted stays deleted. Every migration stays too, because your databases have run it. Then it installs, copies the new skills, runs the typecheck and lists what is left for you. Look at the changes and commit them yourself.

| It says                                                                                 | What to do                                                                                                                           |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| A file has conflict markers                                                             | Resolve them, then run `pnpm install` and `pnpm typecheck`.                                                                          |
| The typecheck finds errors in the `test-support` of a module from `create-app resource` | Run `create-app resource sample` and carry over what differs in `src/modules/sample/test-support`. Then delete `src/modules/sample`. |
| The starter deleted a file that you had edited                                          | Keep yours with `git add -- <path>`, or delete it with `git rm -- <path>`.                                                           |
| pnpm reports a trust downgrade                                                          | Run `pnpm update --depth Infinity`. If you pinned the version yourself, change the pin to a trusted one first.                       |

In a repository with several apps, only the folder of this app must be clean, and only it changes.

## Reuse the generator

Generator modules are available through `@shivaedev/create-app/*.ts`. Compose their Effects with your application’s services when you need scaffolding outside the CLI:

```ts
import { packTemplate } from "@shivaedev/create-app/packTemplate.ts";

const template = packTemplate("/path/to/starter", "/path/to/template.json", "main");
```

The third argument is the Platform commit, or a branch, whose CI workflow the generated app calls. `packTemplate` reads its filesystem service from the Effect environment. Node integrations need `@effect/platform-node` and `@effect/platform-node-shared`; the CLI bundles them. Test-support files stay outside the published archive.

## Requirements

Use Node 24 or newer and pnpm. See the [framework quickstart](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md) for the way from here to a running app.

The [packed starter check](https://github.com/ShivaeDev/platform/blob/main/examples/starter/README.md#check-a-generated-app) proves that generated apps build and pass their stories.
