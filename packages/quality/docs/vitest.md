# Vitest

An app on Platform gets this setup from [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme). Another repository installs `vitest`, and `@shivaedev/test-story` with `happy-dom` when it has tests for screens. Its `vitest.config.ts` is:

```ts
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { defineConfig } from "vitest/config";

export default defineConfig({ test: testProjects() });
```

## The name of a file decides how it runs

| File                         | Runs                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `orders.spec.ts`             | in Node                                                                                        |
| `orders.dom.spec.tsx`        | with a DOM                                                                                     |
| `parsePrice.unit.test.ts`    | in Node, for pure code; a call to files, the network or another process fails the test         |
| `build.heavy.spec.ts`        | after all others, one file at a time, for tests that start a compiler or another heavy program |
| `restore.slow.spec.ts`       | only with `--project slow`                                                                     |
| `contract.typecheck.test.ts` | never; the compiler checks it                                                                  |

## State leaks between files

The files that one worker runs share their modules, because loading every module again for each file costs a third of the time. So a variable at the top of a module keeps its value for the next test file. Set such state inside a story and reset it when the story ends.

## Database connections decide how many workers run

`testProjects` starts as many workers as your PostgreSQL has connections for: by default 80 connections, 14 for each worker, so five workers. If tests fail with "too many clients", or your server allows more, say so:

```ts
testProjects({ connectionBudget: 200, connectionsPerWorker: 14 });
```

Leave some connections for other programs; `SHOW max_connections` tells you the limit of the server. `{ maxWorkers: 4 }` sets the number directly.

## Coverage

`quality ci --coverage` measures one run. `testProjects({ coverage: true })` measures every run, and takes Vitest's own coverage options in place of `true`. Files that no test loads count too.

A test script that runs [`vitest-rerun`](https://github.com/ShivaeDev/platform/tree/main/packages/vitest-rerun#readme) writes its JUnit report to `test-results/tests.junit.xml`, and none to `coverage/junit.xml`.

## Add a reporter

Add it to Vitest's own instead of replacing them:

```ts
import { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
	test: { ...testProjects(), reporters: [...configDefaults.reporters, "junit"] },
});
```
