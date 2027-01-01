# @shivaedev/platform

Platform is for your agent: you say what app you want, and it builds it with one settled way for each job. This package brings all the others that an app runs on, at versions that were tested together. [How Platform fits together](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/README.md) shows what is in it.

It holds no code. You import each module from the package that owns it:

```ts
import { webHost } from "@shivaedev/server/webHost.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { NotFound } from "@shivaedev/errors/taxonomy.ts";
```

## Start an app

[`pnpm create @shivaedev/app my-app`](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/quickstart.md) makes one that is set up already.

In an app that you have, add `@shivaedev/platform` to `dependencies`, and `@shivaedev/test-story` and `@shivaedev/quality` to `devDependencies`. Then let pnpm link the packages they bring, in `pnpm-workspace.yaml`:

```yaml
publicHoistPattern: [ "@shivaedev/*" ]
```

Without that line, TypeScript finds none of them. Do not list a package that Platform or test-story brings: two entries can end up at two versions. Quality names such an entry, and a missing line.

Install the libraries that your packages work with, such as `effect`, `react`, `react-dom`, `pg-boss` and `better-auth`, at the versions pnpm asks for. Tools such as `@shivaedev/build` and `@shivaedev/deploy` are development dependencies of their own.

## Upgrade

A release with something to do for you raises the minor version and has a `### Breaking` section in the changelog, with the steps for every package. Without that section there is nothing to do. `pnpm dlx @shivaedev/create-app@latest update` takes the new versions in any app, and lists only the breaking changes that are about something the app uses, with its files. So start with the command, and not with the changelogs or a full test run: CI has tested your last commit. An app made by `create-app` also gets what changed in new apps.

## In a library or a published tool

Declare each package you import. Whoever installs yours may not have the line above.
