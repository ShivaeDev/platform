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

pnpm holds back versions that are younger than a day, so shortly after a release this makes an older app. `pnpm '--config.minimum-release-age-exclude=@shivaedev/*' create @shivaedev/app my-app` takes the newest, and still waits for the packages of others.

## Create an app

The folder may have a parent path. Its last part becomes the name of the package, so write it in lowercase. It must be new or empty.

| Flag        | What it does                                                     |
| ----------- | ---------------------------------------------------------------- |
| `--minimal` | Leaves out the notes example. Later updates leave it out too.    |
| `--no-git`  | Makes no Git repository. Inside another one, it never makes one. |

The command writes `.env.local` with a new secret and the addresses of two local databases, installs everything, and commits the app. [Your first app](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/quickstart.md) goes on from there, and the README of the new app has its commands.

The app comes with a GitHub workflow that calls Platform's [`app-ci.yml`](https://github.com/ShivaeDev/platform/blob/main/.github/workflows/app-ci.yml), which runs `pnpm ready` against PostgreSQL. A push to `main` with exactly the files that a pull request's run passed with takes over that run's reports, so a merge costs no second run. You choose only its `runner`. Its `.railway/railway.ts` describes the [deployment on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md).

## Add a resource

In the app, run:

```sh
pnpm dlx @shivaedev/create-app resource bookmarks
pnpm format
```

It writes a module that works: a table whose rows belong to an account, a list and a form at `/bookmarks`, and stories. `pnpm dev` finds it by its folder and applies its migration. No file outside the folder changes, so the command ends with the line that links the page in your menu. [Add a feature](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/add-a-feature.md) makes it into something of yours.

Stop `pnpm dev` before you run it if the table needs other columns. `pnpm dev` applies a migration as soon as it sees it, and one that has run never changes.

Use lowercase letters, digits and hyphens in the name. `reading-lists` makes the table `reading_lists` and the module `ReadingLists`. A file that exists is named and stays as it is.

When you change the fields, change the items in `server/lifecycle.spec.ts` too.

The command uses the version in `.create-app.json`, so the files fit the packages that the app has.

## Take starter updates

Commit your work, then run in the app:

```sh
pnpm dlx @shivaedev/create-app@latest update
```

It raises the packages and merges what changed in the starter since your version. Your edits stay and what you deleted stays deleted. Every migration stays too, because your databases have run it, and so does a starter file that your own code imports. `package.json` and the catalogs in `pnpm-workspace.yaml` never conflict: what you set stays, versions only go up, and the update names the settings that the starter changed as well. Then it installs, rewrites your imports of what moved to another module, copies the new skills and runs the typecheck, and once the types pass also `pnpm format` and `pnpm lint`. It lists what is left for you: the breaking changes since your version that your app has to change or that you should read, with the files, placeholder texts it brought, and what failed. The list goes by names, so read the changelog of a part whose behavior matters to you, such as jobs or notifications. Run `pnpm ready` last, look at the changes and commit them yourself.

| It says                                                                                     | What to do                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A file has conflict markers                                                                 | Resolve them, then run `pnpm install` and `pnpm typecheck`.                                                                                                                   |
| The typecheck failed                                                                        | Repair from the top of its list, where a missing name or file stands that makes other errors. Then run `pnpm format`, `pnpm lint` and, last, `pnpm ready`.                    |
| Imports are gone and no breaking change names them                                          | Look in the package for what took their place.                                                                                                                                |
| The typecheck or a story fails in the kit or a story of a module from `create-app resource` | Run `create-app resource sample` and carry over what differs in `src/modules/sample`. Then delete it. In an app with React screens, compare with `src/modules/notes` instead. |
| The starter deleted a file that you had edited                                              | Keep yours with `git add -- <path>`, or delete it with `git rm -- <path>`.                                                                                                    |
| Breaking changes took away a name that your app still has                                   | Start with these, in the files under each entry. A document such as `AGENTS.md` can be among them.                                                                            |
| Breaking changes name nothing that can be looked up                                         | Read each. Some are steps for the owner, such as a file to write before the next store build: tell them.                                                                      |
| Breaking changes are about something your app imports                                       | Read each entry and look at the files under it. Most need nothing. An entry that only took away names your app never used is left out.                                        |
| pnpm could not install the new packages                                                     | Undo with `git reset --hard`, do what the message says, commit, and run the update again.                                                                                     |

The starter sets `minimumReleaseAge` in `pnpm-workspace.yaml`, so pnpm takes no version of a package before it is 7 days old: a hacked release is usually found within days. An app without that setting gets it with the update. Younger versions in its lockfile are replaced by older ones, and the update names them. If you pinned one of them yourself, pin an older version first.

**An app with React screens stays on React.** The starter draws with Effect UI. As long as your app has `src/client/main.tsx`, an update brings its screens, their stories and test kits, and the settings of the browser build up to the last starter with React, and everything else up to the newest. You raise React's own packages yourself. `create-app resource` stops in such an app, because it writes pages for Effect UI.

An app that create-app did not make has no `.create-app.json`. The same command then raises its packages and the commit of `app-ci.yml` in its `ci.yml`, runs the same checks and lists the same breaking changes, and leaves out what changed in the starter.

In a repository with several apps, only the folder of this app must be clean, and only it changes.
