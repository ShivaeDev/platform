import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { repositoryTracks } from "#test/repositoryTracks.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

// The local rule prints the files it was given, which are the files Quality checks.
function listing(...sources: readonly string[]): string {
	return `import { defineRule } from "@shivaedev/quality/rule.ts";
const check = ({ sources }) => [{ file: ".", message: \`checks \${sources.map(({ path }) => path).join(", ")}.\` }];
export default { local: [defineRule({ check, description: "Lists files.", id: "local/checked" })], sources: ${JSON.stringify(sources)} };
`;
}

const STOCK = { quality: { toolOwned: [{ glob: "src/ui/button.tsx", reason: "The registry owns this file." }] } };

const NOT_CHECKED = [
	".worktrees/copy/src/mod.ts",
	"apps/web/node_modules/v/index.ts",
	"apps/web/src/ui/button.tsx",
	"packages/w/build/drop.ts",
	"packages/y/generated/drop.ts",
	"packages/z/build/a.scratch.ts",
	"packages/z/build/gen.ts",
	"src/generated/output.ts",
	"src/private.ts",
];

const CHECKED = [
	"apps/web/src/ui/button.test.tsx",
	"apps/web/src/ui/handWritten.tsx",
	"narrow.config.ts",
	"packages/y/generated/keep.ts",
	"packages/z/build/keep.ts",
	"packages/z/build/sub/gen.ts",
	"quality.config.ts",
	"src/Z.ts",
	"src/a.ts",
	"src/a10.ts",
	"src/a2.ts",
	"src/generated/authored.ts",
];

repositoryStory.it(
	"quality checks the files people write: it leaves out what Git ignores unless it is tracked, installed packages, worktrees and stock files",
	[
		qualityInstalled(),
		repositoryHas(
			...[...NOT_CHECKED, ...CHECKED].filter((path) => !path.endsWith(".config.ts")).map((path) => ({ content: "export const value = 1;\n", path })),
			{ content: "node_modules/\nbuild/\n*.scratch.ts\n/packages/z/build/gen.ts\nsrc/generated/\n", path: ".gitignore" },
			{ content: "generated/*\n!generated/keep.ts\n", path: "packages/y/.gitignore" },
			{ content: "!build/\n", path: "packages/z/.gitignore" },
			{ content: "private.ts\n", path: ".git/info/exclude" },
			{ content: JSON.stringify({ name: "web", ...STOCK }), path: "apps/web/package.json" },
			{ content: listing("."), path: "quality.config.ts" },
			{ content: listing("packages/y", "src/a.ts", "packages/w", "src/a.ts"), path: "narrow.config.ts" },
		),
		repositoryTracks("src/generated/authored.ts"),
	],
	function* ({ runs }) {
		yield* withMatchers((expect) => {
			function checks(...paths: readonly string[]) {
				return expect.objectContaining({ outcome: "rejected" as const, stdout: expect.stringContaining(`checks ${paths.join(", ")}.`) });
			}
			return outcomes([
				["the whole repository", () => runs("lint"), checks(...CHECKED)],
				["only the configured sources", () => runs("lint", "--config", "narrow.config.ts"), checks("packages/y/generated/keep.ts", "src/a.ts")],
			]);
		});
	},
	CLI_TIMEOUT,
);

const BROKEN = "// @ts-ignore\ndebugger;\nexport const actual = 1;\n";

repositoryStory.it(
	"quality lints and fixes an authored file that Git tracks in an ignored folder or that stands beside a stock file, and leaves its neighbour alone",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: "node_modules/\nsrc/generated/\n", path: ".gitignore" },
			{
				content: JSON.stringify({ dependencies: { "@base-ui/react": "1.0.0" }, name: "app", private: true, type: "module", ...STOCK }),
				path: "package.json",
			},
			{ content: BROKEN, path: "src/generated/WrongFolder/badName.ts" },
			{ content: "{}", path: "src/generated/BadNotes.json" },
			{ content: BROKEN, path: "src/generated/output.ts" },
			{ content: `import "@base-ui/react";\n${BROKEN}`, path: "src/ui/button.tsx" },
			{ content: BROKEN, path: "src/ui/handWritten.tsx" },
		),
		repositoryTracks("src/generated/WrongFolder/badName.ts", "src/generated/BadNotes.json"),
	],
	function* ({ outcome, reads, runs, stdout }) {
		yield* runs("lint");
		yield* withMatchers((expect) =>
			outcomes([
				["lint", () => outcome(), "rejected"],
				...["src/generated/WrongFolder/badName.ts", "src/ui/handWritten.tsx"].map(
					(path) =>
						[
							`Biome and Quality findings in ${path}`,
							() => stdout(),
							expect.stringMatching(new RegExp(`noDebugger.*${path}:2.*suppressions/no-inline.*${path}`, "su")),
						] as const,
				),
				["folder name", () => stdout(), expect.stringContaining("files/folder-names")],
				["name of a file that is not code", () => stdout(), expect.stringMatching(/files\/other-names.*BadNotes\.json/su)],
				["output Git ignores", () => stdout(), expect.not.stringContaining("src/generated/output.ts")],
				["stock file", () => stdout(), expect.not.stringContaining("src/ui/button.tsx")],
				["dependency that only the stock file imports", () => stdout(), expect.not.stringContaining("@base-ui/react")],
			]),
		);

		yield* runs("fix");
		yield* withMatchers((expect) =>
			outcomes([
				["authored file in the ignored folder", () => reads("src/generated/WrongFolder/badName.ts"), expect.not.stringContaining("debugger;")],
				["authored file beside the stock file", () => reads("src/ui/handWritten.tsx"), expect.not.stringContaining("debugger;")],
				["output Git ignores", () => reads("src/generated/output.ts"), BROKEN],
				["stock file", () => reads("src/ui/button.tsx"), `import "@base-ui/react";\n${BROKEN}`],
			]),
		);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"lint and fix pass when the only tracked file in an ignored folder is one that Biome cannot read",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: "node_modules/\nsrc/generated/\n", path: ".gitignore" },
			{ content: "export function value(): number {\n\treturn 1;\n}\n", path: "src/value.ts" },
			{ content: "Generated notes", path: "src/generated/notes.txt" },
		),
		repositoryTracks("src/generated/notes.txt"),
	],
	function* ({ runs }) {
		yield* withMatchers((expect) =>
			outcomes([
				["lint", () => runs("lint"), expect.objectContaining({ outcome: "passed" })],
				["fix", () => runs("fix"), expect.objectContaining({ outcome: "passed" })],
			]),
		);
	},
	CLI_TIMEOUT,
);
