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

Every package here comes with it. Add none of them to your `package.json`: two entries can end up at two versions.

## Upgrade

`pnpm dlx @shivaedev/create-app@latest update` takes the new versions in any app and lists only the breaking changes that are about something the app uses, with its files. So start with the command, and not with the changelogs or a full test run: CI has tested your last commit.
