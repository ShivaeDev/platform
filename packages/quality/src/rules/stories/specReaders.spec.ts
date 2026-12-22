import { specHelpers } from "#rules/stories/specHelpers.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";
import { inStory } from "#testing/storySpecFiles.ts";

const MATCHER = `function correlated(spans: readonly { traceId: string; parentId?: string }[], traceId: string) {
	return spans.filter((span) => span.traceId === traceId).map((span) => span.parentId);
}`;

const TRACING = {
	content: `${MATCHER}
const readTrace = (span: { traceId: string }) => span.traceId;
const start = () => app.start(); // reported
function seed() { traces.push({ traceId: "seed" }); } // reported
const trace = (() => ({})); // reported
const idle = function () {}; // reported
const read = Effect.fn("read")(function* () {}); // reported
export default function () {} // reported
${inStory("expect(correlated(spans, readTrace(root))).toEqual(['root']);")}
`,
	path: "apps/desktop/test/dev-tracing.test.ts",
};

ruleStory.it(
	"tests/spec-helpers accepts a pure trace-correlation matcher beside its package specs, reports setup and actions in every form, and leaves source and test-support alone",
	[
		repositoryHas(
			{ content: '{"workspaces":["apps/*"]}', path: "package.json" },
			{ content: '{"name":"@example/desktop"}', path: "apps/desktop/package.json" },
			{ content: "export const tracing = 'enabled';\nexport function start() {}", path: "apps/desktop/src/tracing.ts" },
			{ content: "export const start = () => app.start();", path: "apps/desktop/src/test-support/tracing.ts" },
			TRACING,
		),
	],
	function* ({ check, locations }) {
		yield* check(specHelpers);
		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(TRACING)));
	},
);

for (const helper of [
	"const start = () => Effect.map(program, transform);",
	"function seed() { return { traceId: 'fixture' }; }",
	"const start = (result = app.start()) => result;",
	"const start = (app) => app.start();",
	"const read = (store: { get(): string }) => store.get();",
	"const read = (spans: string[]) => spans.map(app.read);",
	"const read = (span: string) => span.replace('old', app.read);",
	"const read = (spans: string[]) => spans.map(async (span) => span);",
	"function read(spans) { spans.sort(); return spans; }",
	"function read(spans) { return spans.map((span) => { span.seen = true; return span; }); }",
	"const read = async (spans) => spans;",
	"function* read(spans) { return yield spans; }",
	"const start = () => { const result = app.start(); return result; };",
]) {
	ruleStory.it(
		`tests/spec-helpers keeps setup and actions in the kit: ${helper}`,
		[repositoryHas({ content: [helper, inStory('expect("ready").toBe("ready");')].join("\n"), path: "src/tracing.spec.ts" })],
		function* ({ check, locations }) {
			yield* check(specHelpers);
			yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/tracing.spec.ts:1"]));
		},
	);
}

for (const imported of [
	'import { expect as matching } from "vitest"; const correlate = (span) => matching.objectContaining({ traceId: span.traceId });',
	'import * as testing from "vitest"; const correlate = (span) => testing.expect.not.objectContaining({ parentId: span.id });',
]) {
	ruleStory.it(
		`tests/spec-helpers accepts a pure asymmetric trace matcher: ${imported}`,
		[repositoryHas({ content: [imported, inStory("expect(span).toEqual(correlate(root));")].join("\n"), path: "src/tracing.spec.ts" })],
		function* ({ check }) {
			yield* assertThat(yield* check(specHelpers), (actual) => actual.toEqual([]));
		},
	);
}

for (const helper of [
	'import { expect as matching } from "vitest"; const correlate = (matching) => matching.objectContaining({});',
	'import { expect as matching } from "vitest"; const checked = (span) => matching(span.traceId).toEqual("root");',
	"const render = (span) => <div>{span.traceId}</div>;",
]) {
	ruleStory.it(
		`tests/spec-helpers keeps actions and render helpers out of pure readers: ${helper}`,
		[repositoryHas({ content: [helper, inStory('expect("ready").toBe("ready");')].join("\n"), path: "src/tracing.dom.spec.tsx" })],
		function* ({ check, locations }) {
			yield* check(specHelpers);
			yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/tracing.dom.spec.tsx:1"]));
		},
	);
}
