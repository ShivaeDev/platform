import { namedValues } from "#rules/stories/namedValues.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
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
};

ruleStory.it(
	"a story asserts observed items or a value with a name, and writes a number only for nothing and for an exit code",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(namedValues);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
