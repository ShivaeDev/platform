import { manifestsApplication } from "#rules/manifestsApplication.ts";
import {
	application,
	entryPointWorkspace,
	generatedApplication,
	HOIST_WORKSPACE,
	linkedPieceLockfile,
	PLAIN_WORKSPACE,
	platformApp,
	staleMcpLockfile,
	twoCopiesFinding,
} from "#test/applicationFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const APP = application("modules/app/package.json", platformApp);

const UNHOISTED = {
	file: "modules/app/package.json",
	message:
		'Depends on "@shivaedev/platform", but pnpm-workspace.yaml does not hoist @shivaedev/*. Add `publicHoistPattern: ["@shivaedev/*"]` to pnpm-workspace.yaml so the pieces platform brings resolve by their own names.',
	subject: "publicHoistPattern",
};

const REPEATED_PIECES = [
	{ entry: "@shivaedev/platform", field: "dependencies", piece: "@shivaedev/sql" },
	{ entry: "@shivaedev/test-story", field: "devDependencies", piece: "@shivaedev/test" },
] as const;

ruleStory.it(
	"manifests/application asks an application on platform to hoist @shivaedev/* until its pnpm workspace does",
	[repositoryHas(...entryPointWorkspace, PLAIN_WORKSPACE, APP)],
	function* ({ check, writes }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) => actual.toEqual([UNHOISTED]));

		yield* writes(HOIST_WORKSPACE);

		yield* assertThat(yield* check(manifestsApplication), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"manifests/application reports a piece that an application lists beside platform or test-story, which brings it",
	[
		repositoryHas(
			...entryPointWorkspace,
			HOIST_WORKSPACE,
			application("modules/app/package.json", {
				...platformApp,
				dependencies: { ...platformApp.dependencies, "@shivaedev/sql": "workspace:*" },
				devDependencies: { ...platformApp.devDependencies, "@shivaedev/test": "workspace:*" },
			}),
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) =>
			actual.toEqual(
				REPEATED_PIECES.map(({ entry, field, piece }) => ({
					file: "modules/app/package.json",
					message: `Lists "${piece}" in ${field} beside "${entry}", which already brings it. Remove "${piece}" from ${field} and keep importing it by its own name.`,
					subject: piece,
				})),
			),
		);
	},
);

ruleStory.it(
	"manifests/application lets a library declare its pieces directly without hoisting them",
	[
		repositoryHas(...entryPointWorkspace, PLAIN_WORKSPACE, {
			content: `${JSON.stringify({ dependencies: { "@shivaedev/sql": "workspace:*" }, devDependencies: { "@shivaedev/test": "workspace:*", "@shivaedev/test-story": "workspace:*" }, name: "@shivaedev/library" })}\n`,
			path: "modules/library/package.json",
		}),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"manifests/application reports an application whose own mcp pin resolves a second errors beside platform's, until the pin moves",
	[repositoryHas(...generatedApplication, HOIST_WORKSPACE, staleMcpLockfile("0.11.1", "0.16.0"))],
	function* ({ check, writes }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) =>
			actual.toEqual([
				twoCopiesFinding("package.json", "@shivaedev/errors", '0.16.0 through "@shivaedev/mcp" and 0.17.0 through "@shivaedev/platform"', "0.17.0"),
				twoCopiesFinding("package.json", "@shivaedev/mcp", '0.11.1 through "@shivaedev/mcp" and 0.12.0 through "@shivaedev/platform"', "0.12.0"),
			]),
		);

		yield* writes(staleMcpLockfile("0.12.0", "0.17.0"));

		yield* assertThat(yield* check(manifestsApplication), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"manifests/application finds the second copies in a lockfile whose packages have so many peers that pnpm writes their keys the long way",
	[repositoryHas(...generatedApplication, HOIST_WORKSPACE, staleMcpLockfile("0.11.1", "0.16.0", "(effect@4.2.0)".repeat(80)))],
	function* ({ check }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) =>
			actual.toEqual([
				twoCopiesFinding("package.json", "@shivaedev/errors", '0.16.0 through "@shivaedev/mcp" and 0.17.0 through "@shivaedev/platform"', "0.17.0"),
				twoCopiesFinding("package.json", "@shivaedev/mcp", '0.11.1 through "@shivaedev/mcp" and 0.12.0 through "@shivaedev/platform"', "0.12.0"),
			]),
		);
	},
);

ruleStory.it(
	"manifests/application follows linked workspace pieces' dependencies but not their development dependencies",
	[
		repositoryHas(
			...entryPointWorkspace,
			HOIST_WORKSPACE,
			application("modules/app/package.json", { ...platformApp, dependencies: { ...platformApp.dependencies, "@shivaedev/discord": "0.3.0" } }),
			linkedPieceLockfile,
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) =>
			actual.toEqual([
				twoCopiesFinding(
					"modules/app/package.json",
					"@shivaedev/errors",
					'0.16.0 through "@shivaedev/discord" and 0.17.0 through "@shivaedev/platform"',
					"0.17.0",
				),
			]),
		);
	},
);

ruleStory.it(
	"manifests/application reports a lockfile it cannot read instead of passing it",
	[repositoryHas(...generatedApplication, HOIST_WORKSPACE, { content: "importers: [not, a, map]\n", path: "pnpm-lock.yaml" })],
	function* ({ check }) {
		yield* assertThat(yield* check(manifestsApplication), (actual) =>
			actual.toEqual([
				{
					file: "pnpm-lock.yaml",
					message: "pnpm-lock.yaml: expected pnpm's lockfile layout (importers: Expected object)",
					subject: "pnpm-lock.yaml",
				},
			]),
		);
	},
);
