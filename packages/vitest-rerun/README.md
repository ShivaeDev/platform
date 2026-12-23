# @shivaedev/vitest-rerun

A flaky test should get a clean second chance, and you should learn that it needed one. This package runs Vitest, reruns only the failed tests of a CI run in a fresh process, and writes the tests that passed only on a rerun to `flaky-tests.json` beside the usual JUnit report.

## Why you want this

Vitest's built-in `retry` repeats a failed test in the same worker, with the same module state, mocks and open handles that may have caused the failure. A retry there can fail for the wrong reason, or pass while hiding that the first attempt broke something. A rerun in a new process starts from nothing, like the first attempt did.

```sh
vitest-rerun -- --coverage
```

When a test fails once in CI and then passes, the run succeeds and `test-results/flaky-tests.json` names it:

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

The JUnit report still describes the whole run, so CI, coverage and test dashboards see one result per test.

## Using it

### How a run works

`vitest-rerun` runs `vitest run` once in a child process. If tests failed and reruns are left, it starts a new process that runs only those tests, by their Vitest test IDs. Each rerun is one more attempt, and only what still fails takes part in the next one. The run ends when every test passes or the reruns are used up. It exits with `0` when everything passed, `1` when something still fails, and `2` for invalid options.

A failure outside a test reruns its whole file: a file that did not load, and a `beforeAll` or `afterAll` that failed at file level or in a nested suite. Tests of that file that had passed run again too, and a new failure of theirs counts. A test, suite or hook that the rerun skips keeps its earlier failure.

Some failures no rerun can repair, so the run fails without one, also when tests failed beside them: an unhandled error, such as an exception thrown after a test finished, a crashed worker, and a failure outside the test files, such as in `globalSetup`.

A rerun must collect the tests that the attempt before it collected, with the same names. When a test appears, disappears or changes its name, `vitest-rerun` prints a message that names it and fails the run, and the reports of the attempt before stay. A test name that holds a random value or the time is the usual cause.

Every attempt gets `NODE_ENV=test`, `TEST=true` and `VITEST=true`, as the Vitest CLI sets them before it loads the config. It also gets `NODE_COMPILE_CACHE`, set to Node's own folder for it in the system's temporary directory, so test workers and the Node programs that tests start read compiled code there instead of compiling Vitest and Effect again. A value that the caller set is kept.

### Options

```sh
vitest-rerun [--reruns <whole number>] [--output-dir <directory>] [--] [vitest run arguments]
```

`--reruns` sets how many reruns may follow the first attempt; it defaults to `1` in CI, where the `CI` variable is set, and to `0` on your own machine, so that a red test answers at once. `--output-dir` sets where the reports go; it defaults to `test-results`. `--help` prints the line above and runs no test. Every other argument, and everything after `--`, goes to `vitest run`, for example `--project`, `--shard`, `--coverage` or a filter such as `checkout.test.ts:12`.

Reporters are the exception. A reporter that Vitest ran in each attempt would describe only that attempt, so `vitest-rerun` prints Vitest's default reporter, writes the reports below and ignores `--reporter`. [`quality ci --coverage`](https://github.com/ShivaeDev/platform/blob/main/packages/quality/README.md) adds a JUnit reporter for `coverage/junit.xml`; a test script that runs `vitest-rerun` writes `tests.junit.xml` instead of it.

### Retries and coverage thresholds

Vitest's project `retry` is set to `0`. A `retry` on a test or suite still repeats it in the same worker and leaves no record, so remove it; Quality's `tests/global-retries` reports it.

The coverage of every attempt is merged into the configured reports directory, so a test that passed the first time keeps its coverage. Leave `coverage.thresholds` out: Vitest checks them after each attempt, and a rerun alone covers little.

### Reports

A run first deletes the reports that an earlier run left in its output directory, then writes:

| File               | Contents                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `tests.junit.xml`  | Each test once, with its final result, the time of all its attempts and its file in a `file` attribute. |
| `flaky-tests.json` | The tests that failed and then passed on a rerun. Written only when there are any.                      |

The JUnit `classname` is the file's path relative to the Vitest root. When the test runs in a named Vitest project, the project comes first, as in `|unit| src/checkout.test.ts`, so a file that runs in two projects has a distinct `classname` in each.

Each recovery also prints a `- Flaky:` line, which is appended to the GitHub Actions job summary when `GITHUB_STEP_SUMMARY` is set. A file that did not load and a hook that failed have no test to name, so their recovery appears only there, as a collection failure or a hook failure of the file.

### flaky-tests.json

The file holds one entry per test that passed only on a rerun:

| Field       | Value                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------- |
| `classname` | The JUnit `classname` of the test's `testcase`, exactly as in `tests.junit.xml`.          |
| `name`      | The JUnit `name` of the test's `testcase`: its describe blocks and title joined by `>`.   |
| `file`      | The test file's path relative to the Vitest root, the same as the JUnit `file` attribute. |
| `attempts`  | How many attempts the test took, counting the one that passed.                            |
| `durations` | Each attempt's duration in milliseconds, in order, including the final passing attempt.   |
| `messages`  | The error message of each failed attempt, in order.                                       |

Read the file with the `FlakyTests` schema from `@shivaedev/vitest-rerun/flakyTests.ts`:

```ts
import { Schema } from "effect";
import { FlakyTests } from "@shivaedev/vitest-rerun/flakyTests.ts";

const flaky = Schema.decodeUnknownSync(Schema.fromJsonString(FlakyTests))(contents);
```

### From Effect

Run it from Effect with `main(args, cwd)` from `@shivaedev/vitest-rerun/main.ts`, the program the command line runs. `args` are the command-line arguments and `cwd` is the directory every attempt runs in. It succeeds with the run's exit code and needs `FileSystem`, `Path` and `ChildProcessSpawner`, which `NodeServices.layer` from `@effect/platform-node` provides. The package's other modules run the command line and its attempt processes; import only `main.ts` and `flakyTests.ts`.

### Install and limits

```sh
npm install --save-dev @shivaedev/vitest-rerun vitest effect @effect/platform-node @effect/platform-node-shared
```

`vitest`, `effect` and the Effect Node platform packages are peers, so your own versions run the tests. The package needs Node 24 or later. It is built for ShivaeDev repositories and may change without a deprecation period.
