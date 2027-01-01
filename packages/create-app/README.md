# @shivaedev/create-app

Makes a new app on Platform with one command: sign-in, PostgreSQL, background jobs, an admin area and a page of notes that you can change. It also adds modules to that app and brings it up to date later.

```sh
pnpm create @shivaedev/app my-app
```

It installs everything, writes `.env.local` and makes the first commit. [Your first app](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/quickstart.md) goes on from there, and the README of the new app has its commands.

`--minimal` leaves out the notes example, also in later updates. `--no-git` makes no Git repository.

pnpm holds back versions that are younger than a day, so shortly after a release this makes an older app. `pnpm '--config.minimum-release-age-exclude=@shivaedev/*' create @shivaedev/app my-app` takes the newest, and still waits for the packages of others.

The app brings a GitHub workflow that runs `pnpm ready` for each pull request that is ready for review, and for each push to `main` whose files no pull request has tested. You choose only its `runner`. It also brings a description of its [deployment on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md).

## Add a resource

Commit your work, then run in the app:

```sh
pnpm dlx @shivaedev/create-app resource bookmarks
pnpm format
```

It writes a module that works: a table whose rows belong to an account, a list and a form at `/bookmarks`, and stories. Start each new module this way and change it, because [Add a feature](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/add-a-feature.md) goes on from these files. No file outside the folder changes, so the command ends with the line that links the page in your menu.

**Stop `pnpm dev` before you run it if the table needs other columns.** `pnpm dev` applies the migration as soon as it sees it, and one that has run never changes.

## Take starter updates

Commit your work, then run in the app:

```sh
pnpm dlx @shivaedev/create-app@latest update
```

It raises the packages and merges what changed in the starter since your version. Your edits stay and what you deleted stays deleted. Then it installs, rewrites imports of what moved, runs the checks, and ends with a list of what is left for you. Take that list from the top, run `pnpm ready` last, look at the changes and commit them yourself. `pnpm update` alone raises the packages without the rest.

Three things in that list need more than it says:

- **Breaking changes that name nothing in your app** can be steps for the owner, such as a file to write before the next store build. Tell them.
- **A part whose behavior matters to you,** such as jobs or notifications, can change without a name changing. Read its changelog as well.
- **A module from `create-app resource` fails in its kit or its stories.** Run `create-app resource sample`, carry over what differs in `src/modules/sample`, and delete `sample` before you start `pnpm dev`, which would make its table.

**An app with React screens stays on React.** As long as it has `src/client/main.tsx`, its screens, their stories and the settings of the browser build stay at the last starter with React, and everything else goes up to the newest. You raise React's own packages yourself.

An app that create-app did not make can run the same command. It raises the packages, runs the checks and lists the breaking changes, and leaves out what changed in the starter.
