# @shivaedev/environment

This package answers one question for every Platform package and application: is this process a deployment? Development conveniences such as a mailer that prints sign-in links, local trace storage and `127.0.0.1` defaults are safe only on a developer's machine or in a test run. When each package read `NODE_ENV` its own way, one of them treated a forgotten or unfamiliar value as development, and a deployment printed live tokens to its logs.

The ideal is one tiny definition that fails closed: only an explicit `NODE_ENV=development` or `NODE_ENV=test` is development, and everything else, unset included, is a deployment. When goals conflict, failing closed comes first, then one shared reading over per-package variants, then convenience for local setups. Quality's `boundaries/node-env` rule keeps every other module from reading `NODE_ENV` itself, so extend this module rather than adding a reading elsewhere.

Read the [README](README.md) for usage and the repository [AGENTS.md](../../AGENTS.md) for how the packages fit together.
