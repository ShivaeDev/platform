import { importsManifest } from "#rules/imports/manifest.ts";
import { noTestCode } from "#rules/imports/noTestCode.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const ASSEMBLY = 'export { support as fixture } from "./test-support/support.ts";\n';

// The rule counts the package as production code, so its own use of test support is the finding.
const PRODUCTION = 'export { support as fixture } from "./test-support/support.ts"; // reported: Move the shared code into a production module\n';

const FIXTURES = {
	"apps/cyclic/package.json": '{ "name": "cyclic", "private": true }',
	"apps/cyclic/src/cycle.ts": 'import "../../harness/src/harness.ts";\n',
	"apps/cyclic/src/fixture.ts": ASSEMBLY,
	"apps/exported/package.json": '{ "name": "exported", "private": true, "exports": { "./*.ts": "./src/*.ts" } }',
	"apps/exported/src/fixture.ts": ASSEMBLY,
	"apps/harness/package.json": '{ "name": "harness", "private": true }',
	"apps/harness/src/harness.ts": 'import "../../cyclic/src/fixture.ts";\n',
	"apps/imported/package.json": '{ "name": "imported", "private": true }',
	"apps/imported/src/fixture.ts": PRODUCTION,
	"apps/indirect/package.json": '{ "name": "indirect", "private": true }',
	"apps/indirect/src/cycle.ts": 'import "../../releasedHarness/src/harness.ts";\n',
	"apps/indirect/src/fixture.ts": PRODUCTION,
	"apps/installed/package.json": '{ "name": "installed", "private": true, "bin": "./src/fixture.ts" }',
	"apps/installed/src/fixture.ts": PRODUCTION,
	"apps/published/package.json": '{ "name": "published" }',
	"apps/published/src/fixture.ts": PRODUCTION,
	"apps/releasedHarness/package.json": '{ "name": "releasedHarness", "private": true }',
	"apps/releasedHarness/src/harness.ts": 'import "../../indirect/src/fixture.ts";\n',
	"apps/rootStarted/package.json": '{ "name": "rootStarted", "private": true }',
	"apps/rootStarted/src/fixture.ts": PRODUCTION,
	"apps/server/package.json": '{ "name": "server" }',
	"apps/server/src/app.ts": `import "../../imported/src/fixture.ts";
import "../../releasedHarness/src/harness.ts";
export type { Fixture } from "../../typed/src/fixture.ts";
import "./test-support/shop.ts"; // reported: Imports test code through "./test-support/shop.ts".
`,
	"apps/server/src/shop.spec.ts": `import "exported/fixture.ts";
import "../../harness/src/harness.ts";
import "../../imported/src/fixture.ts";
import "../../installed/src/fixture.ts";
import "../../published/src/fixture.ts";
import "../../releasedHarness/src/harness.ts";
import "../../rootStarted/src/fixture.ts";
import "../../started/src/fixture.ts";
import "../../startedBuild/src/fixture.ts";
import "../../testScript/src/fixture.ts";
import "../../typed/src/fixture.ts";
import "./test-support/shop.ts";
`,
	"apps/server/src/test-support/shop.ts": "export const shop = 1;\n",
	"apps/started/package.json": '{ "name": "started", "private": true, "scripts": { "start": "node ./src/fixture.ts" } }',
	"apps/started/src/fixture.ts": PRODUCTION,
	"apps/startedBuild/package.json": '{ "name": "startedBuild", "private": true, "scripts": { "start": "node ./dist/fixture.js" } }',
	"apps/startedBuild/src/fixture.ts": PRODUCTION,
	"apps/testScript/package.json": '{ "name": "testScript", "private": true, "scripts": { "test:fixture": "node ./src/fixture.ts" } }',
	"apps/testScript/src/fixture.ts": ASSEMBLY,
	"apps/typed/package.json": '{ "name": "typed", "private": true }',
	"apps/typed/src/fixture.ts": PRODUCTION,
	"apps/untested/package.json": '{ "name": "untested", "private": true }',
	"apps/untested/src/fixture.ts": PRODUCTION,
	"package.json": '{ "workspaces": ["apps/*"], "scripts": { "start": "node apps/rootStarted/dist/fixture.js" } }',
};

const SUPPORT = Object.fromEntries(
	Object.keys(FIXTURES)
		.filter((path) => path.endsWith("/fixture.ts"))
		.map((path) => [path.replace("fixture.ts", "test-support/support.ts"), "export const support = 1;\n"]),
);

ruleStory.it(
	"a private package that only tests reach may use test support, also through another one; a package that is published, started or imported by production code may not",
	[repositoryShows({ ...FIXTURES, ...SUPPORT }), repositoryLinks("node_modules/exported", "../apps/exported")],
	function* ({ check, marked }) {
		yield* check(noTestCode);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual({ ...FIXTURES, ...SUPPORT }));
	},
);

const DEVELOPMENT_DEPENDENCY = {
	"apps/server/package.json": '{ "name": "server", "devDependencies": { "traces": "workspace:*" } }',
	"apps/server/src/test-support/tracing.ts": 'import "../../../traces/src/trace.ts";\n',
	"apps/server/src/tracing.ts": 'import "../../traces/src/trace.ts"; // reported\n',
	"apps/traces/package.json": '{ "name": "traces", "exports": { "./*.ts": "./src/*.ts" } }',
	"apps/traces/src/trace.ts": "export const trace = 1;\n",
	"package.json": '{ "workspaces": ["apps/*"] }',
};

ruleStory.it(
	"test support may import a development dependency that production code may not",
	[repositoryShows(DEVELOPMENT_DEPENDENCY)],
	function* ({ check, marked }) {
		yield* check(importsManifest);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(DEVELOPMENT_DEPENDENCY));
	},
);
