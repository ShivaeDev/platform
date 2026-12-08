---
"@shivaedev/vitest-rerun": minor
---

### Breaking

- `@shivaedev/vitest-rerun`: `main(args, cwd)` from `@shivaedev/vitest-rerun/main.ts` is the one way to run Vitest with reruns, and every module other than `main.ts` and `flakyTests.ts` is internal. `@shivaedev/vitest-rerun/vitest-runner/service.ts` (`VitestRunner`, including `VitestRunner.layer`), `@shivaedev/vitest-rerun/vitest-runner/layer.ts` (`vitestRunnerLayer`), `@shivaedev/vitest-rerun/vitest-runner/open.ts` (`open`) and `@shivaedev/vitest-rerun/VitestRuntime.ts` (`VitestRuntime`) are gone. Migrate a host that ran attempts through them to `main(args, cwd)` with the same Vitest arguments after `--`.
