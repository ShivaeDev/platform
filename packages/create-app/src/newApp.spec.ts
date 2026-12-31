import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";
import {
	configuredIdentity,
	emptyFolder,
	enclosingRepository,
	fullAppToCompare,
	guessableEmail,
	installationFails,
	installedPackageManager,
	missingGit,
	qualityGateExits,
	workspaceHolds,
} from "#test/traits.ts";

const SETUP_TIMEOUT = 120_000;
const NOT_EMPTY = "the destination must be an empty folder.";
const BAD_NAME = "create-app: The final folder name must be a lowercase npm package name.";

application.it(
	"create-app makes the app in the folder it is given, commits it as Create App when Git knows no author, ignores secrets and local output, and prints next steps that work in a folder with an apostrophe and a space",
	[guessableEmail],
	function* ({ closingMessage, commits, createApp, gitStates, printedCdLeadsTo, uncommittedChanges }) {
		yield* createApp("Anna's apps/my-app");

		yield* outcomes([
			["closing message", () => closingMessage(), `Created Anna's apps/my-app.\n\nNext steps:\n  cd 'Anna'\\''s apps/my-app'\n  pnpm dev`],
			["the printed cd leads to", () => printedCdLeadsTo(), "Anna's apps/my-app"],
			["commits", () => commits(), ["Create App <create-app@localhost>: Initialize a generated app"]],
			["uncommitted changes", () => uncommittedChanges(), []],
			[
				"Git",
				() =>
					gitStates(
						"pnpm-lock.yaml",
						".github/workflows/ci.yml",
						".env.local",
						".browser-check/1.png",
						"coverage/lcov.info",
						"test-results/flaky-tests.json",
						"node_modules/.cache/@shivaedev/server/traces.db",
					),
				{
					".browser-check/1.png": "ignored",
					".env.local": "ignored",
					".github/workflows/ci.yml": "tracked",
					"coverage/lcov.info": "ignored",
					"node_modules/.cache/@shivaedev/server/traces.db": "ignored",
					"pnpm-lock.yaml": "tracked",
					"test-results/flaky-tests.json": "ignored",
				},
			],
		]);
	},
);

application.it(
	"a new app carries its own name, databases and private secret, keeps the starter's manifest fields and holds nothing of the starter's own maintenance",
	[],
	function* ({
		authSecret,
		createApp,
		databaseUrls,
		file,
		fileLines,
		filesMentioning,
		guidanceLink,
		manifestFields,
		modesOtherThan644,
		packageName,
		starterManifestFields,
		unusedPins,
	}) {
		const databases = {
			"DATABASE_URL": "postgresql://postgres:postgres@127.0.0.1:55432/my_app_dev",
			"TEST_DATABASE_URL": "postgresql://postgres:postgres@127.0.0.1:55432/my_app_test",
		};

		yield* createApp("my-app", "--no-git");

		yield* outcomes([
			["name in package.json", () => packageName(), "my-app"],
			["package.json fields", () => manifestFields(), yield* starterManifestFields()],
			["pins nothing refers to", () => unusedPins(), []],
			["README title", () => fileLines("README.md", 1), ["# my-app"]],
			["name in the browser tab", () => file("index.html"), expect.stringContaining("<title>My app</title>")],
			["name in the mails", () => file("src/server/mailLook.ts"), expect.stringContaining('name: "My app"')],
			["CLAUDE.md links to", () => guidanceLink(), "AGENTS.md"],
			["databases in .env.local", () => databaseUrls(".env.local"), databases],
			["databases in .env.example", () => databaseUrls(".env.example"), databases],
			["secret of 32 bytes", () => authSecret(), expect.stringMatching(/^[\w-]{43}$/u)],
			["files not readable by all", () => modesOtherThan644(), { ".env.local": "600" }],
			["files that mention the starter", () => filesMentioning("starter"), []],
			["files that mention @shivaedev/source", () => filesMentioning("@shivaedev/source"), []],
			["files that follow Platform's main branch", () => filesMentioning("@main"), []],
		]);
	},
);

application.it("a new app has every file that the add-a-feature guide imports from it", [], function* ({ createApp, guideImportsMissing }) {
	yield* createApp("my-app", "--no-git");

	expect(yield* guideImportsMissing()).toStrictEqual([]);
});

application.it(
	"a minimal app is the full app without the notes module, its dependency and that dependency's pin, records that it is minimal, has its own secret and no unused code or pin, and has no repository after --no-git",
	[fullAppToCompare],
	function* ({ createApp, dependsOn, exists, filesDifferingFrom, filesMissingFrom, filesOnlyIn, generationRecord, unusedCode }) {
		yield* outcomes([["notes dependency", () => dependsOn("@tanstack/react-table"), true]]);

		yield* createApp("my-app", "--minimal", "--no-git");

		yield* outcomes([
			["only in the full app", () => filesOnlyIn("full/my-app"), ["src/modules/notes/"]],
			["only in the minimal app", () => filesMissingFrom("full/my-app"), []],
			["different files", () => filesDifferingFrom("full/my-app"), [".create-app.json", ".env.local", "package.json", "pnpm-workspace.yaml"]],
			["notes dependency", () => dependsOn("@tanstack/react-table"), false],
			["generation record", () => generationRecord(), { minimal: true, name: "my-app" }],
			[".git", () => exists(".git"), false],
			["unused code", () => unusedCode(), []],
		]);
	},
);

application.it(
	"create-app fills an empty folder that is already there, and the first commit has the author Git is configured with",
	[configuredIdentity, emptyFolder("my-app")],
	function* ({ answer, commits, createApp }) {
		yield* createApp("my-app");

		yield* outcomes([
			["answer", () => answer(), "created"],
			["commits", () => commits(), ["App Author <author@example.com>: Initialize a generated app"]],
		]);
	},
);

application.it(
	"on a machine without Git, create-app still makes the app, without a repository",
	[missingGit],
	function* ({ answer, createApp, exists }) {
		yield* createApp("my-app");

		yield* outcomes([
			["answer", () => answer(), "created"],
			["package.json", () => exists("package.json"), true],
			[".git", () => exists(".git"), false],
		]);
	},
);

application.it(
	"inside another repository, create-app installs the app without a repository of its own, and leaves the other one without a commit, a staged file or a hook",
	[qualityGateExits(0), installedPackageManager, enclosingRepository],
	function* ({ answer, createApp, enclosingCommits, enclosingHook, enclosingStaged, exists }) {
		yield* createApp("apps/my-app");

		yield* outcomes([
			["answer", () => answer(), "created"],
			["node_modules", () => exists("node_modules"), true],
			[".git", () => exists(".git"), false],
			["commits of the other repository", () => enclosingCommits(), []],
			["staged in the other repository", () => enclosingStaged(), []],
			["hook of the other repository", () => enclosingHook(), "no hook"],
		]);
	},
	SETUP_TIMEOUT,
);

application.it(
	"create-app formats the app before the first commit, and when Quality's hook refuses that commit it names the failed command and where the files are",
	[qualityGateExits(7), installedPackageManager],
	function* ({ answer, commits, createApp, qualityCalls, qualityGateSaw }) {
		yield* createApp("my-app");

		yield* outcomes([
			[
				"answer",
				() => answer(),
				"create-app: git commit --quiet -m 'Initialize a generated app' failed (exit 1). The generated files remain in <workspace>/my-app.",
			],
			["Quality calls in order", () => qualityCalls(), ["pnpm run format", "quality hooks pre-commit"]],
			["commits", () => commits(), []],
			["the hook saw staged", () => qualityGateSaw(), expect.arrayContaining(["package.json", "pnpm-lock.yaml", "src/server/main.ts"])],
		]);
	},
	SETUP_TIMEOUT,
);

application.it(
	"when the installation fails, create-app says how to retry and commits nothing, and running it again refuses the folder and keeps its files and secret",
	[installationFails],
	function* ({ answer, commits, createApp, workspaceFiles }) {
		yield* createApp("my-app");

		const files = yield* workspaceFiles();
		expect(files).toHaveProperty(["my-app/.env.local"], expect.stringContaining("BETTER_AUTH_SECRET="));
		yield* outcomes([
			["answer", () => answer(), "create-app: pnpm run setup failed (exit 7). Run pnpm run setup in my-app to retry, then commit the app."],
			["commits", () => commits(), []],
		]);

		yield* createApp("my-app");

		yield* outcomes([
			["second answer", () => answer(), `create-app: Refusing to write into my-app: ${NOT_EMPTY}`],
			["files", () => workspaceFiles(), files],
		]);
	},
);

const occupied = { "document": "user data", "hidden/.keep": "user data" };

application.it(
	"create-app refuses a file, a folder with a hidden file and a name npm does not allow, and leaves the workspace as it was",
	[workspaceHolds(occupied)],
	function* ({ createApp, workspaceFiles }) {
		yield* outcomes([
			["file", () => createApp("document"), `create-app: Refusing to write into document: ${NOT_EMPTY}`],
			["hidden file", () => createApp("hidden"), `create-app: Refusing to write into hidden: ${NOT_EMPTY}`],
			["name", () => createApp("Bad Name"), BAD_NAME],
			["workspace", () => workspaceFiles(), occupied],
		]);
	},
);
