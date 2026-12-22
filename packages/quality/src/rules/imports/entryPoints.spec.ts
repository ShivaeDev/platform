import { importsManifest } from "#rules/imports/manifest.ts";
import { application, entryPointWorkspace, generatedApplication, HOIST_WORKSPACE, pieceImports, platformApp } from "#test/applicationFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WORKSPACE = repositoryHas(...entryPointWorkspace, HOIST_WORKSPACE);

ruleStory.it(
	"imports/manifest lets an application import the pieces its platform and test-story entry points bring by their own names",
	[WORKSPACE, repositoryHas(application("modules/app/package.json", platformApp), ...pieceImports)],
	function* ({ check }) {
		yield* assertThat(yield* check(importsManifest), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"imports/manifest keeps test-story's pieces out of an application's runtime code",
	[
		WORKSPACE,
		repositoryHas(application("modules/app/package.json", platformApp), {
			content: 'import { story } from "@shivaedev/test/story.ts";\nexport const shipped = story;\n',
			path: "modules/app/src/app.ts",
		}),
	],
	function* ({ check }) {
		const findings = yield* check(importsManifest);

		yield* assertThat(findings, (actual, expect) =>
			actual.toEqual([expect.objectContaining({ file: "modules/app/src/app.ts", subject: "@shivaedev/test" })]),
		);
	},
);

ruleStory.it(
	"imports/manifest requires a library that tests with test-story to declare each piece it imports",
	[
		WORKSPACE,
		repositoryHas(
			{
				content: `${JSON.stringify({ devDependencies: { "@shivaedev/test-story": "workspace:*" }, name: "@shivaedev/library" })}\n`,
				path: "modules/app/package.json",
			},
			...pieceImports,
		),
	],
	function* ({ check }) {
		const findings = yield* check(importsManifest);

		yield* assertThat(findings.map((finding) => finding.subject).toSorted(), (actual) => actual.toEqual(["@shivaedev/sql", "@shivaedev/test"]));
	},
);

ruleStory.it(
	"imports/manifest tells an application without the entry point that brings a piece which entry point to add",
	[WORKSPACE, repositoryHas(application("modules/app/package.json", { dependencies: platformApp.dependencies }), ...pieceImports)],
	function* ({ check }) {
		const findings = yield* check(importsManifest);

		yield* assertThat(findings, (actual, expect) =>
			actual.toEqual([
				expect.objectContaining({
					message: expect.stringContaining('An application can instead add "@shivaedev/test-story" to devDependencies, which brings it.'),
					subject: "@shivaedev/test",
				}),
			]),
		);
	},
);

ruleStory.it(
	"imports/manifest lets a generated application import what its installed entry packages bring, test-only pieces from tests alone, and no package that nothing brings",
	[
		repositoryHas(
			...generatedApplication,
			{ content: 'import { users } from "@shivaedev/admin/users.ts";\nexport const listed = users;\n', path: "src/admin.ts" },
			{ content: 'import { repository } from "@shivaedev/sql/repository.ts";\nexport const app = repository;\n', path: "src/app.ts" },
			{ content: 'import { story } from "@shivaedev/test/story.ts";\nexport const checked = story;\n', path: "src/app.test.ts" },
			{ content: 'import { story } from "@shivaedev/test/story.ts";\nexport const shipped = story;\n', path: "src/shipped.ts" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(importsManifest);

		yield* assertThat(
			findings.map(({ file, subject }) => `${file} ${subject ?? ""}`),
			(actual) => actual.toEqual(["src/admin.ts @shivaedev/admin", "src/shipped.ts @shivaedev/test"]),
		);
	},
);
