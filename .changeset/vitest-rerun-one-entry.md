---
"@shivaedev/vitest-rerun": minor
---

### Breaking

- `@shivaedev/vitest-rerun`: `VitestRunner`, `vitestRunnerLayer` and the `VitestRuntime` service are gone, so a host can no longer supply its own Vitest runtime, and the README no longer documents `runAttempt`. `main(args, cwd)` from `@shivaedev/vitest-rerun/main.ts` is the one Effect entry. Migrate a host that called `runAttempt` with `vitestRunnerLayer` to `main` with the same Vitest arguments after `--`, and import `RunOptions`, `Selection` and `AttemptRunner` from `@shivaedev/vitest-rerun/AttemptRunner.ts` instead of `/VitestRuntime.ts`.
