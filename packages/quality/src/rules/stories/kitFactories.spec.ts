import { storySpecs } from "#rules/stories/specs.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";
import { factoryFiles, spec } from "#testing/storySpecFiles.ts";

const STORIES = spec(`import { test } from "vitest";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { orders } from "#test/factoryOrders.ts";
function buildLocal() { return storyKit({}); }
const buildArrow = () => storyKit({});
const local = buildLocal();
const arrow = buildArrow();
orders.it("places an order", [engineConfiguration("configured engine", () => ({}))], () => {});
local.it("places an order", engineConfiguration("configured engine", () => ({})), () => {});
arrow.it("places an order", [], () => {});
test("plain", () => {}); // reported
`);

const NO_KIT = spec(
	`import { plainOrders } from "#test/plainOrders.ts";
plainOrders.it("plain", [], () => {}); // reported
`,
	"src/plain.spec.ts",
);

ruleStory.it(
	"tests/story-specs accepts stories of a kit that a factory returns, with their traits declared inline, and reports a plain test beside them and a factory that returns no kit",
	[
		repositoryHas(
			...factoryFiles("export function buildOrderKit() { const kit = storyKit({}); return { ...kit, extra: () => {} }; }"),
			{
				content: `import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
function build() { const unused = () => storyKit({}); return { it: () => {}, extra: unused }; }
export const plainOrders = build();
`,
				path: "src/test-support/plainOrders.ts",
			},
			STORIES,
			NO_KIT,
		),
	],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(STORIES, NO_KIT)));
	},
);
