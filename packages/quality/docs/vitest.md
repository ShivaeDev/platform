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

Node loads `*.spec.ts` and `*.heavy.spec.ts` files by itself, as it loads the app, so nothing is transformed for them. They cannot import what only Vite understands, such as a `.tsx` file or an address that ends in `?url`; Node then says `Unknown file extension ".tsx"`. A test of a component gets `.dom` in its name. A story kit that serves both kinds of story loads its page when a story opens it, with `await import("#client/App.tsx")`.

## State leaks between files

The files that one worker runs share their modules, because loading every module again for each file costs a third of the time. So a variable at the top of a module keeps its value for the next test file. Set such state inside a story and reset it when the story ends.

## Five workers

`testProjects` starts five workers, because each may hold 14 PostgreSQL connections and a server allows about 100. If tests fail with "too many clients", or your server allows more, set Vitest's own option after it:

```ts
export default defineConfig({ test: { ...testProjects(), maxWorkers: 3 } });
```

## Coverage

`quality ci --coverage` measures one run and writes `coverage/lcov.info`. To count files that no test loads, set `include` in Vitest's own `coverage`.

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
