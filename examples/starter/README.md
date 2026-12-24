# @shivaedev/starter

The app that `create-app` copies for everybody who starts on Platform. This page is for those who change it. The [quickstart](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md) is for those who use it.

A new app gets these files, except this page, `AGENTS.md`, `published-versions.json` and `src/platform-stories`. Its own `README.md`, `AGENTS.md` and `pnpm-workspace.yaml` are here as [`app-readme.md`](app-readme.md), [`app-agents.md`](app-agents.md) and [`pnpm-workspace.copy.yaml`](pnpm-workspace.copy.yaml).

## Run it here

Run `bash ./script/update` at the root of the repository. Copy `.env.example` to `.env.local` in this folder and replace the secret with the output of `openssl rand -base64 32`. Then:

```sh
pnpm dev
```

It uses Platform's source, so a change to a package shows here at once.

## Stories about Platform

[`src/platform-stories`](src/platform-stories) holds what only a whole app can prove about Platform: the ready account page over a real sign-in, a deploy that hands jobs from the old worker to the new one, the commands, and the development server. New apps do not get them. The stories beside them are models for app owners, about one for each thing that a person does.

## Check a generated app

```sh
pnpm --filter @shivaedev/starter check:published
```

It needs PostgreSQL and does what a stranger would do. It packs `create-app`, makes a full and a minimal app outside the workspace, and runs `pnpm ready` in each. The minimal one gets three resources from `create-app resource` first. Then it makes an app with an earlier `create-app`, updates it, and builds and tests that one. The merge queue and the release pull request run it as Packed starter.

Each package comes from this repository when the next release would publish it, and from npm otherwise. So the check also finds a package that needs a release and has no changeset.

## Prove that an app can adopt a package

Add a folder under [`script/starter-published/adoption`](https://github.com/ShivaeDev/platform/tree/main/script/starter-published/adoption) with the sources and stories of a small feature, each named `.ts.txt`. The check copies every folder into its minimal app, serves `sample.routes` of its `sample.ts`, and runs its stories. Take the webhooks folder as the example. None of the stories may skip, and no package makes an app or a CI job of its own for this.
