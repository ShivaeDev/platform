# @shivaedev/vitest-rerun

Give a flaky test a clean second chance in CI, and learn that it needed one. When tests fail, only those run again, in a new process. The run passes when they pass, and a file names each test that needed the rerun.

```json
{
	"scripts": {
		"test": "vitest-rerun"
	}
}
```

Everything you put behind it goes to `vitest run`, such as `--project`, `--coverage` or `checkout.test.ts:12`. Only `--reporter` does not count, because a reporter would describe one attempt and not the run. In CI there is one rerun, and on your own machine none, so that a red test answers at once. `--reruns 2` changes that.

**Remove every `retry` from your tests.** Vitest's own `retry` repeats a test in the same process, with the same mocks and open connections that made it fail, and nothing records it.

**Leave out `coverage.thresholds` as well.** Vitest checks them after each attempt, and a rerun alone covers little. The report puts the coverage of all attempts together.

## See what was flaky

On GitHub, each test that passed only on a rerun gets a line `- Flaky:` in the summary of the job. `test-results/flaky-tests.json` names them too, with how often each was tried and what each failure said. Without a flaky test, the file is not there. To read it, decode it with `FlakyTests` from `@shivaedev/vitest-rerun/flakyTests.ts`.

`test-results/tests.junit.xml` holds every test once, with its final result.

## When a rerun does not help

An error that belongs to no test fails the run without a rerun: one that is thrown after a test has ended, a worker that crashed, or a failure in `globalSetup`. Repair these first. A test whose name holds a random value or the time cannot be found again, so it fails the run too.

## Install

An app from create-app has it. Otherwise:

```sh
pnpm add --save-dev @shivaedev/vitest-rerun vitest effect @effect/platform-node @effect/platform-node-shared
```
