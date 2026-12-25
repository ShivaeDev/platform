import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { packageRoot } from "#testing/adapters/tree.ts";
import { assertThat } from "#testing/assertThat.ts";

// Each is a package whose scripts/task.ts nothing imports.
const STARTED_SCRIPTS = {
	"packages/mocking/package.json":
		'{ "name": "mocking", "type": "module", "scripts": { "test": "vitest run" }, "devDependencies": { "vitest": "*" } }',
	"packages/mocking/src/main.test.ts": 'import { vi } from "vitest"; vi.mock("../scripts/task.ts", () => ({}));',
	"packages/quoting/package.json": '{ "name": "quoting", "type": "module", "scripts": { "start": "node \\"scripts/task.ts\\"" } }',
	...Object.fromEntries(
		["mocking", "quoting"].flatMap((name) => [
			[`packages/${name}/scripts/task.ts`, 'import { task } from "../src/task.ts"; task();'],
			[`packages/${name}/src/abandoned.ts`, "// reported\nexport const abandoned = 1;"],
			[`packages/${name}/src/task.ts`, "export const task = () => 1;"],
		]),
	),
	".gitignore": "node_modules/\n",
	"package.json": '{ "name": "workspace", "private": true, "type": "module", "workspaces": ["packages/*"] }',
};

ruleStory.it(
	"a script that is quoted in a package script or mocked in a test counts as used with everything it imports",
	[repositoryLinks("node_modules/vitest", `${packageRoot}/node_modules/vitest`), repositoryShows(STARTED_SCRIPTS)],
	function* ({ check, marked }) {
		yield* check(unusedCode);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(STARTED_SCRIPTS));
	},
);
