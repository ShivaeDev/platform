import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { logs } from "#test/hookRepository.ts";
import {
	checkoutFails,
	deletes,
	hookInstalled,
	makesExecutable,
	packageScripts,
	projectHas,
	relinks,
	stages,
	stagesLink,
} from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const FORMATTED = { content: "export function value(): number {\n\treturn 1;\n}\n", path: "src/value.ts" };
const UNFORMATTED = { content: "export function value(): number {\nreturn 1;\n}\n", path: "src/value.ts" };
const COMMENTED = { content: "// Repairs #731.\nexport function commented(): number {\n\treturn 1;\n}\n", path: "src/commented.ts" };
const COMMENT_REMOVED = { content: FORMATTED.content, path: COMMENTED.path };
const OTHER_UNFORMATTED = { content: "export function other(): number {\nreturn 2;\n}\n", path: "src/other.ts" };
const TARGET = { content: "export function target(): number {\n\treturn 1;\n}\n", path: "src/target.ts" };
const TOOL = { content: "export function tool(): number {\n\treturn 1;\n}\n", path: "src/tool.ts" };
const GONE = { content: "export function gone(): number {\n\treturn 1;\n}\n", path: "src/gone.ts" };
const TRACKED_UNFORMATTED = { content: "export function full(): number {\nreturn 1;\n}\n", path: "src/full.ts" };
const UNTRACKED_UNFORMATTED = { content: "export function stray(): number {\nreturn 1;\n}\n", path: "src/stray.ts" };
const PROJECT_RULE = {
	content: '{ "extends": ["@shivaedev/quality/biome/preset.json"], "linter": { "rules": { "nursery": { "noFloatingPromises": "error" } } } }\n',
	path: "biome.json",
};
const FLOATING_PROMISE_OVER_THE_LINE_LIMIT = {
	content: "export async function load(): Promise<void> {\n\tawait Promise.resolve();\n}\n\nexport function start(): void {\n\tload();\n}\n",
	path: "src/load.ts",
};
const VENDOR_STAGED = { content: "export function vendor(): number {\n\treturn 1;\n}\n", path: "src/vendor.ts" };
const VENDOR_EDITED = { content: "export function vendor(): number {\n\treturn 2;\n}\n", path: "src/vendor.ts" };

checkoutStory.it(
	"a commit that stages a file Biome would format or a comment that names an issue is refused, names each file and its repair, and leaves the copies already fixed on disk",
	[stages(UNFORMATTED, OTHER_UNFORMATTED, COMMENTED), projectHas(FORMATTED, COMMENT_REMOVED), hookInstalled()],
	function* ({ commitErrors, commitOutcome, commits, history, reads }) {
		yield* commits("Unformatted");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["fixed after staging", () => commitErrors(), expect.stringContaining("src/value.ts  Is not formatted. Run `quality fix src/value.ts`.")],
				["not fixed", () => commitErrors(), expect.stringContaining("src/other.ts  Is not formatted. Run `quality fix src/other.ts`.")],
				["comment", () => commitErrors(), expect.stringContaining('src/commented.ts:1  Refers to a pull request or issue: "#731".')],
				["verdict", () => commitErrors(), expect.stringContaining("quality: pre-commit failed: the staged files have findings.")],
				["history", () => history(), ["Base"]],
				["fixed copy on disk", () => reads(FORMATTED.path), FORMATTED.content],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"a commit checks only what is staged, leaves every later edit, deletion, link and mode as it was, and waits for no script, line limit or rule that reads the whole project",
	[
		packageScripts({ "quality:commit": logs("repository checked"), "typecheck": logs("typechecked") }),
		stages(FORMATTED, GONE, TARGET, TOOL, FLOATING_PROMISE_OVER_THE_LINE_LIMIT),
		stagesLink("src/current.ts", "target.ts"),
		projectHas(UNFORMATTED, TRACKED_UNFORMATTED, UNTRACKED_UNFORMATTED, PROJECT_RULE),
		deletes(GONE.path),
		relinks("src/current.ts", "tool.ts"),
		makesExecutable(TOOL.path),
		hookInstalled(),
	],
	function* ({ commitErrors, commitOutcome, commits, linkTarget, mode, reads, scriptLog }) {
		yield* commits("Staged clean");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "committed"],
				["check", () => commitErrors(), expect.stringContaining("quality: checking the 6 staged files with Biome and the comment rules.")],
				["edited copy", () => reads(UNFORMATTED.path), UNFORMATTED.content],
				["deleted file", () => reads(GONE.path), undefined],
				["link", () => linkTarget("src/current.ts"), "tool.ts"],
				["target of the staged link", () => reads(TARGET.path), TARGET.content],
				["mode", () => mode(TOOL.path), "755"],
				["scripts that ran", () => scriptLog(), []],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the commit check puts every working copy back when the staged content cannot be checked out",
	[checkoutFails(VENDOR_STAGED.path), stages(UNFORMATTED, VENDOR_STAGED), projectHas(FORMATTED, VENDOR_EDITED)],
	function* ({ outcome, reads, runs, stderr }) {
		yield* runs("hooks", "pre-commit");

		yield* withMatchers((expect) =>
			outcomes([
				["check", () => outcome(), "invalid"],
				["reason", () => stderr(), expect.stringContaining("smudge filter broken failed")],
				["copy that Git had replaced", () => reads(FORMATTED.path), FORMATTED.content],
				["copy that Git had not replaced", () => reads(VENDOR_EDITED.path), VENDOR_EDITED.content],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the commit check that cannot put one working copy back restores the others and prints the command that recovers it",
	[stages(VENDOR_STAGED, UNFORMATTED), projectHas(VENDOR_EDITED, FORMATTED)],
	function* ({ commitCheckWhileFolderReplaces, reads, stderr }) {
		yield* commitCheckWhileFolderReplaces(FORMATTED.path);

		yield* withMatchers((expect) =>
			outcomes([
				[
					"copy that stays away",
					() => stderr(),
					expect.stringMatching(
						/quality: cannot put back the working copy of src\/value\.ts: .+\n {2}git cat-file blob [0-9a-f]{40} > src\/value\.ts && chmod 644 src\/value\.ts\n/u,
					),
				],
				["restored copy", () => reads(VENDOR_EDITED.path), VENDOR_EDITED.content],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the commands that the commit check printed bring the working copy back after the check was killed",
	[stages(UNFORMATTED), projectHas(FORMATTED)],
	function* ({ commitCheckKilledWhileBiomeRuns, reads, runsPrintedRecovery }) {
		yield* commitCheckKilledWhileBiomeRuns();

		yield* outcomes([["copy on disk", () => reads(FORMATTED.path), UNFORMATTED.content]]);

		yield* runsPrintedRecovery();

		yield* outcomes([["copy on disk", () => reads(FORMATTED.path), FORMATTED.content]]);
	},
	CLI_TIMEOUT,
);
