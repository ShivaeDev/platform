import { storyEngine } from "#rules/stories/engine.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";
import { factoryFiles, prerequisiteFiles, spec } from "#testing/storySpecFiles.ts";

const IGNORED = spec(`import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { orders as built } from "#test/factoryOrders.ts";
import { app as orders } from "#test/index.ts";
const title = "adds";
const { it: scenario } = orders;
const registered = orders.it;
const buildLocal = () => storyKit({});
const local = buildLocal();
function sum() { expect(add(1, 2)).toBe(3); }

orders.it("adds", [], () => { expect(add(1, 2)).toBe(3); }); // reported
orders.it(title, [] as const, sum); // reported
orders.it("adds", [], ({ place }) => { expect({ place: 3 }).toBeDefined(); }); // reported
orders.it("adds", [], ({ place }) => { run((place) => place()); }); // reported
orders.it.runIf({ configured: true, requirement: "set ORDERS_URL to run it" })("adds", [], sum); // reported
scenario("adds", [], sum); // reported
registered("adds", []); // reported
built.it("adds", [], sum); // reported
local.it("adds", [], sum); // reported

orders.it("calls a verb", [], function* ({ place }) { yield* place(); });
orders.it("calls a verb by another name", [], function* ({ place: submit }) { yield* submit(); });
orders.it("calls a verb in a callback", [], ({ place }) => { return run(() => place()); });
orders.it("hands a verb on", [], ({ place }) => { run({ place }); });
orders.it("reads the verbs object", [], function* (verbs) { yield* verbs.place(); });
orders.it("has a trait", [configured], sum);
orders.it("tells an action", [], function* ({ story }) { story.tell("an action happens"); });
orders.it("reads its test context", [], function* (_, context) { expect(context.task.name).toBeDefined(); });
function* placed({ place }) { yield* place(); }
orders.it("has a named body", [], placed);
const plain = { it() {} };
plain.it("is not a story", [], sum);
`);

ruleStory.it(
	"tests/story-engine reports each story without a trait that ignores its verbs, its story and its test context, however it is registered, and names both repairs",
	[
		repositoryHas(
			...factoryFiles("export function buildOrderKit() { const kit = storyKit({}); return { ...kit, extra: () => {} }; }"),
			IGNORED,
			...["src/orders.unit.test.ts", "src/orders.typecheck.test.ts", "src/orders.ts"].map((path) => spec(IGNORED.content, path)),
		),
	],
	function* ({ check, locations }) {
		const [finding] = yield* check(storyEngine);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(IGNORED)));
		yield* assertThat(finding?.message, (actual) =>
			actual.toMatch(/through one of the kit's verbs or traits.*move the test to orders\.unit\.spec\.ts, which reaches no engine and mocks nothing/u),
		);
	},
);

const UNDRIVEN = `import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
storyKit({}).it("starts and stops", [], () => {}); // reported
`;
const APP = spec(UNDRIVEN, "modules/app/src/orders.spec.ts");

ruleStory.it(
	"tests/story-engine lets a package that test-story runs on declare a story that ignores its kit",
	[repositoryHas(...prerequisiteFiles, spec(UNDRIVEN, "modules/engine/src/engine.spec.ts"), APP)],
	function* ({ check, locations }) {
		yield* check(storyEngine);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(APP)));
	},
);
