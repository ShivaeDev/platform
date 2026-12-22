import { globalRetries } from "#rules/stories/globalRetries.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	".github/workflows/ci.yml": `steps:
  - run: curl --retry 3 localhost
  - run: pnpm vitest run --retry 2 // reported
`,
	"package.json": `{
	"scripts": {
		"test": "vitest run --retry=2", // reported
		"fetch": "curl --retry 3 localhost",
		"watch": "vitest"
	}
}
`,
	"script/fetch.ts": `run("curl", ["--retry", "3"]);
`,
	"script/slow.ts": `exec("vitest run slow --retry 2"); // reported
`,
	"script/test.sh": `#!/bin/sh
pnpm exec vitest run --retry 2 // reported
`,
	"script/test.ts": `run("vitest", ["run", "--retry=2"]); // reported
`,
	"src/orders.spec.ts": `import { describe, it } from "vitest";
import { orders } from "#test/orders.ts";

describe("orders", { retry: 1 }, () => { // reported: find out why the test fails now and then
	it("ships", { retry: 2 }, () => {}); // reported
	it.each(["tea", "rice"])("ships %s", { retry: 1 }, () => {}); // reported
	orders.it("cancels", [], function* () {}, { retry: 2 }); // reported

	it("waits", { timeout: 1000 }, () => {
		expect(sent("test")).toEqual({ retry: 2 });
		queue.define("send", { retry: 2 }, () => {});
	});
	it.each([{ retry: 1 }])("sends again", () => {});
});
`,
	"src/orders.ts": `export const send = it("sends", { retry: 2 }, () => {});
export const workflow = "steps:\\n  - run: pnpm vitest run --retry 2";
export const queues = { test: { retry: 2 } };
`,
	"vitest.config.ts": `export default defineConfig({
	server: { retry: 1 },
	test: {
		retry: 2, // reported
	},
});
`,
};

ruleStory.it(
	"no test, config or script repeats a failed test, because the repeat hides that the test is flaky",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(globalRetries);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
