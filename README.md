# ShivaeDev Platform

Platform is for your agent, not for you. You say what app you want. Your agent builds it here, where the arguments about frameworks, code style, tests, sign-in and deployment are already settled, one way each.

Paste this to your agent:

```text
Run `pnpm create @shivaedev/app my-app`, then read my-app/CLAUDE.md.
Build me an app where my climbing group plans its trips: who comes,
who drives, who brings which rope. Show me when it runs.
```

It starts from an app that runs: accounts, PostgreSQL, a background worker, an admin area, and lists that update in every open window. From there your agent adds what you asked for. The packages keep it on the rails: the compiler and the lint stop much of what an agent likes to get wrong, and say what to write instead.

- **Put it online:** say "Put it on Railway". Your agent follows [the first deploy](./packages/deploy/docs/first-deploy.md) and tells you which accounts it needs from you.
- **Get what is new:** say "Update Platform". That is one command, and it lists what your agent has left to do.
- **See one running:** [platform.shivae.dev](https://platform.shivae.dev) is built with it, and everybody can write on it. [Its code](./examples/website/README.md) is here.

Platform is written in Effect, by agents, for people who know how apps are built and are tired of deciding it all again. It is pre-1.0 and changes nearly every day.

## You are the agent

- **Build an app:** [Your first app](./packages/platform/docs/quickstart.md) makes one and shows where things are. [Add a feature](./packages/platform/docs/add-a-feature.md) builds a module.
- **Find the package for a job:** [How Platform fits together](./packages/platform/docs/README.md) names each one. There is one per job, so look there before you write something general.
- **Import a module** by its path inside the package's source folder, such as `@shivaedev/sql/transact.ts`. No package has a root entry or re-exports another one, so a bundler sees only what you use.
- **Change Platform itself:** [Work on Platform](./docs/development.md) has the setup, the tests and CI.
