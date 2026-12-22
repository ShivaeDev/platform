import { globalRetries } from "#rules/stories/globalRetries.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const REGISTRATIONS = {
	content: `import { it, test, describe, suite } from "vitest";
import * as runner from "vitest";
import { orders } from "#test/orders.ts";
it("works", { retry: 2 }, () => {}); // reported
test("works", () => {}, { retry: 0 }); // reported
describe("orders", { retry }, () => {}); // reported
suite("orders", () => {}, { "retry": 2 }); // reported
it.runIf(true)("works", { retry: 1 }, () => {}); // reported
it.each([1, 2])("works %s", { retry: 1 }, () => {}); // reported
it.each\`value\`("works", { retry: 1 }, () => {}); // reported
runner.test("works", { retry: 1 }, () => {}); // reported
it.effect("works", () => Effect.void, { retry: 1 }); // reported
orders.it.only("works", [], function* () {}, { retry: 2 }); // reported
it("works", { timeout: 1000 }, () => { const data = { retry: 1 }; });
it.each([{ retry: 1 }])("works %s", () => {});
queue.define("send", { retry: 2 }, () => {});
`,
	path: "src/orders.spec.ts",
};

ruleStory.it(
	"tests/global-retries reports a retry on every kind of test, suite and story registration, and accepts retries of the product",
	[repositoryHas(REGISTRATIONS, { content: 'it("sends", { retry: 2 }, () => {});', path: "src/orders.ts" })],
	function* ({ check, locations }) {
		yield* check(globalRetries);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(REGISTRATIONS)));
	},
);

ruleStory.it(
	"tests/global-retries reports a retry that the Vitest config or a script sets for all tests, and says to find out why a test is flaky",
	[
		repositoryHas(
			{ content: "export default defineConfig({\n\ttest: {\n\t\tretry: 2,\n\t},\n\tserver: { retry: 1 },\n});", path: "vitest.config.ts" },
			{ content: '{\n\t"scripts": {\n\t\t"test": "vitest run --retry=2",\n\t\t"fetch": "curl --retry 3 localhost"\n\t}\n}', path: "package.json" },
			{ content: "steps:\n  - run: curl --retry 3 localhost\n  - run: pnpm vitest run --retry 2\n", path: ".github/workflows/ci.yml" },
			{ content: 'run("vitest", ["run",\n\t"--retry=2",\n]);', path: "script/test.ts" },
			{ content: 'exec("vitest run slow --retry 2");', path: "script/slow.ts" },
			{ content: 'run("curl", ["--retry", "3"]);', path: "script/fetch.ts" },
		),
	],
	function* ({ check, locations, messages }) {
		yield* check(globalRetries);

		yield* assertThat(new Set(yield* locations()), (actual) =>
			actual.toEqual(new Set([".github/workflows/ci.yml:3", "package.json:3", "script/slow.ts:1", "script/test.ts:2", "vitest.config.ts:3"])),
		);
		yield* assertThat(new Set(yield* messages()), (actual) =>
			actual.toEqual(
				new Set([
					"Retries tests, which hides that one of them is flaky. Remove the retry and find out why the test fails now and then: what it waits for, what it shares with another test, or what it reads from the clock. If the run has to repeat a failed test, `vitest-rerun --reruns` does it and records the flake.",
				]),
			),
		);
	},
);
