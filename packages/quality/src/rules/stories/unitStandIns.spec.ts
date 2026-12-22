import { storySpecs } from "#rules/stories/specs.ts";
import { testsFollow } from "#rules/test-names/follow.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { ordersPackage, pureOrders, unitSpec } from "#test/unitFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const UNIT = "src/orders.unit.test.ts";

const KIT = "Drive the engine through the package's story kit in a story, or, if the code under test is pure,";
const WITHOUT_STAND_INS = `${KIT} test it in the .unit file without stand-ins.`;
const WITHOUT_DOM = `A unit test runs without one. ${KIT} test it in the .unit file without the DOM.`;
const REAL_VALUES = "A unit test calls real code with real values and stands nothing in for a collaborator.";
const PURE_APIS = "A unit test uses plain Vitest it and pure APIs without an Effect runner or clock.";

const STAND_INS = {
	content: `import { layer, vi as mocks } from "@effect/vitest";
import { Effect, Layer, ManagedRuntime, Schema } from "effect";
import * as Layers from "effect/Layer";
import { succeed } from "effect/Layer";
import * as v from "vitest";
import { Layer as Coat } from "./layers.ts";
vi.mock("./orders.ts"); // reported
vi.hoisted(() => 1); // reported
v.vi.spyOn(Math, "random"); // reported
vi.spyOn(Math, "max");
mocks.fn(); // reported
vi.stubEnv("TZ", "UTC"); // reported
vi.useFakeTimers(); // reported
vi.restoreAllMocks(); vi.clearAllMocks(); vi.resetAllMocks.bind(vi);
program.pipe(Effect.provide(live)); // reported
Effect.provideService(Prices, prices); // reported
Layer.succeed(Prices, prices); // reported
Layers.empty; // reported
succeed(Prices, prices);
ManagedRuntime.make(live); // reported
layer(live)("orders", () => {}); // reported
Coat.succeed(1);
Effect.succeed(1); Schema.String;
`,
	path: UNIT,
};

ruleStory.it(
	"tests/story-specs reports each mock and each provided service of a unit test once, by any name, and leaves resets, data and lookalikes alone",
	[
		repositoryHas(ordersPackage, pureOrders, STAND_INS, {
			content: "export const Layer = { succeed: (value: number) => value };",
			path: "src/layers.ts",
		}),
	],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(STAND_INS)));
	},
);

ruleStory.it(
	"tests/story-specs asks a unit test that provides services for pure APIs",
	[repositoryHas(ordersPackage, unitSpec('import { it as effect } from "@effect/vitest";\neffect.layer(live)("orders", () => {});'))],
	function* ({ check, messages }) {
		yield* check(storySpecs);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([`Is a unit test but provides services with effect.layer. ${PURE_APIS} ${WITHOUT_STAND_INS}`]),
		);
	},
);

ruleStory.it(
	"tests/story-specs reports a unit test that uses the DOM and asks to test without it",
	[repositoryHas(ordersPackage, unitSpec('window.alert("total");'))],
	function* ({ check }) {
		const findings = yield* check(storySpecs);

		yield* assertThat(findings, (actual) => actual.toEqual([{ file: UNIT, line: 1, message: `Is a unit test but uses the DOM. ${WITHOUT_DOM}` }]));
	},
);

const LOCAL_DOCUMENTS = `const receipt = { body: "order" };
export function first(document: { body: string }) { return document.body; }
export function second({ document }: { document: { body: string } }) { return document.body; }
export function third() { const document = receipt; return document.body; }
export function fourth() { const { document } = { document: receipt }; return document.body; }
`;

ruleStory.it(
	"a unit test may name its own value document, itself or in its fixture, and a global DOM access beside one still counts as the DOM",
	[
		repositoryHas(
			ordersPackage,
			{ content: LOCAL_DOCUMENTS, path: "src/test-support/documents.ts" },
			{ content: `import { first } from "./test-support/documents.ts";\n${LOCAL_DOCUMENTS}`, path: "src/receipt.unit.spec.ts" },
			{ content: `${LOCAL_DOCUMENTS}export const page = document.body;`, path: "src/page.unit.spec.ts" },
			{ content: `${LOCAL_DOCUMENTS}export const page = window.location;`, path: "src/window.unit.spec.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(storySpecs);
		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/page.unit.spec.ts:1", "src/window.unit.spec.ts:1"]));

		yield* check(testsFollow);
		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/page.unit.spec.ts", "src/window.unit.spec.ts"]));
	},
);

ruleStory.it(
	"tests/story-specs reports a mock inside a test-support fixture a unit test imports, naming the import chain",
	[
		repositoryHas(
			ordersPackage,
			{ content: 'import { vi } from "vitest";\nexport const prices = vi.fn();', path: "src/test-support/prices.ts" },
			unitSpec('import { prices } from "./test-support/prices.ts";'),
		),
	],
	function* ({ check }) {
		const findings = yield* check(storySpecs);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{
					file: UNIT,
					line: 1,
					message: `Is a unit test but in src/test-support/prices.ts, which it imports through ${UNIT} -> src/test-support/prices.ts, mocks with vi.fn. ${REAL_VALUES} ${WITHOUT_STAND_INS}`,
				},
			]),
		);
	},
);

ruleStory.it(
	"tests/story-specs reports DOM use in a test-support fixture a unit test reaches through a re-export, naming the import chain",
	[
		repositoryHas(
			ordersPackage,
			{ content: "export const shown = () => document.title;", path: "src/test-support/screen.ts" },
			{ content: 'export { shown } from "./screen.ts";', path: "src/test-support/view.ts" },
			unitSpec('import { shown } from "./test-support/view.ts";'),
		),
	],
	function* ({ check }) {
		const findings = yield* check(storySpecs);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{
					file: UNIT,
					line: 1,
					message: `Is a unit test but in src/test-support/screen.ts, which it imports through ${UNIT} -> src/test-support/view.ts -> src/test-support/screen.ts, uses the DOM. ${WITHOUT_DOM}`,
				},
			]),
		);
	},
);

ruleStory.it(
	"tests/story-specs leaves the Layers of a production module a unit test imports to the import check",
	[
		repositoryHas(
			ordersPackage,
			{ content: 'import { Layer } from "effect";\nexport const live = Layer.empty;\nexport const total = () => 0;', path: "src/orders.ts" },
			unitSpec('import { total } from "./orders.ts";'),
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(storySpecs), (actual) => actual.toEqual([]));
	},
);
