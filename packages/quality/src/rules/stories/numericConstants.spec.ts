import { namedValues } from "#rules/stories/namedValues.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "workspaces": ["packages/*"] }',
	"packages/test-story/package.json": '{ "name": "@shivaedev/test-story" }',
	"packages/test-story/src/telling.spec.ts": `import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

storyKit({}).it("tells", [], function* ({ lines }) {
	expect(lines).toHaveLength(2);
});
`,
	"src/parcels.unit.test.ts": `import { expect, it } from "vitest";
import { parcels } from "#parcels.ts";

it("counts parcels", () => expect(parcels(["tea", "rice"])).toBe(2));
`,
	"src/shipping.spec.ts": `import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

const orders = storyKit({});
const LIMIT = 3;

orders.it("ships", [], function* ({ exitCode, response, run, shipped, total }) {
	expect(response.status).toBe(404); // reported: use HttpStatus.fromLiteral("NotFound"), for example
	expect(shipped).toHaveLength(2); // reported
	expect(total).not.toBe(-1); // reported

	expect(shipped).toEqual(["tea", "rice"]);
	expect(shipped).toHaveLength(LIMIT);
	expect(shipped).toHaveLength(0);
	expect(total).toBeGreaterThan(2);
	expect(run.exitCode).not.toBe(2);
	expect(exitCode).toBe(1);
});
`,
	"src/shop.slow.test.ts": `import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

storyKit({}).it("opens", [], function* ({ customers }) {
	expect(customers).toHaveLength(2); // reported
});
`,
	"src/test-support/opening.ts": `import { expect } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const opens = () =>
	storyKit({}).it("opens", [], function* ({ customers }) {
		expect(customers).toHaveLength(2);
	});
`,
};

ruleStory.it(
	"a story asserts observed items or a value with a name, and writes a number only for nothing and for an exit code",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(namedValues);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
