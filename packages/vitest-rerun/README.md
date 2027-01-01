# @shivaedev/vitest-rerun

Give a flaky test a clean second chance in CI, and learn that it needed one. When tests fail, only those run again, in a new process. The run passes when they pass, and a file names each test that needed the rerun.

```json
{
	"scripts": {
		"test": "vitest-rerun"
	}
}
```

Vitest's own `retry` repeats a test in the same process, with the same mocks and open connections that made it fail. A new process starts from nothing, as the first attempt did.

## Run it

```sh
vitest-rerun [--reruns <whole number>] [--output-dir <directory>] [--] [vitest run arguments]
```

Everything else goes to `vitest run`, such as `--project`, `--shard`, `--coverage` or `checkout.test.ts:12`. Only `--reporter` does not count, because a reporter would describe one attempt and not the run.

In CI there is one rerun, and on your own machine none, so that a red test answers at once. There, a failed run ends with the command that repeats only the files that failed. `--reruns` changes that. The exit code is 0 when every test passed in the end, 1 when one still fails, and 2 for a wrong option.

**Remove every `retry` from your tests.** It still repeats a test in the same process, and nothing records it. **Leave out `coverage.thresholds` as well:** Vitest checks them after each attempt, and a rerun alone covers little. The coverage of all attempts is put together in the report.

## See what was flaky

A run replaces the reports of the one before:

| In `test-results`  | What it holds                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `tests.junit.xml`  | every test once, with its final result, its file and the time of all its attempts             |
| `flaky-tests.json` | the tests that failed and then passed on a rerun. Without such a test, the file is not there. |

On GitHub, each of them also gets a line `- Flaky:` in the summary of the job. The JSON says how often a test was tried, how long each attempt took and what each failure said:

```json
[
	{
		"classname": "src/checkout.test.ts",
		"name": "checkout > charges the card once",
		"file": "src/checkout.test.ts",
		"attempts": 2,
		"durations": [5001.2, 3.4],
		"messages": ["expected 2 to be 1"]
	}
]
```

`classname` and `name` are the same as in the JUnit file. A test in a named Vitest project has the project in front, as in `|unit| src/checkout.test.ts`. Read the file with its Schema:

```ts
import { Schema } from "effect";
import { FlakyTests } from "@shivaedev/vitest-rerun/flakyTests.ts";

const flaky = Schema.decodeUnknownSync(Schema.fromJsonString(FlakyTests))(contents);
```

## When a rerun does not help

- **A file that does not load, or a `beforeAll` or `afterAll` that fails,** runs again as a whole file. When it recovers, only the `- Flaky:` line says so, since no single test was flaky.
- **An error that belongs to no test** fails the run without a rerun: one that is thrown after a test has ended, a worker that crashed, or a failure in `globalSetup`.
- **A test whose name changes from run to run** fails the run too, and a message names it. Take the random value or the time out of the name.

## From Effect

`main(args, cwd)` from `@shivaedev/vitest-rerun/main.ts` is the command as an Effect. It gives the exit code and needs `NodeServices.layer` from `@effect/platform-node`.

## Install

An app from create-app has it. Otherwise:

```sh
pnpm add --save-dev @shivaedev/vitest-rerun vitest effect @effect/platform-node @effect/platform-node-shared
```
