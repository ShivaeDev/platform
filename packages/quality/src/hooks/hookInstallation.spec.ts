import { dirname } from "node:path";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { hookInstalled, linkedWorktree, ownHook, projectIn, withoutConfig } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const EDITED = { content: "export function value(): number {\nreturn 1;\n}\n", path: "src/value.ts" };
const OWN_HOOK = "#!/bin/sh\nmake check\n";

checkoutStory.it(
	"the hook that quality hooks install wrote from one worktree checks the commits of every worktree, in the project's folder and without a config, until it is uninstalled",
	[withoutConfig(), projectIn("app"), linkedWorktree("feature", { files: [EDITED] })],
	function* ({ commitErrors, commitOutcome, commitsEditsIn, hook, hookFile, runs, runsIn, stdout }) {
		const file = yield* hookFile();
		const upToDate = `quality: the pre-commit hook at ${file} is up to date.\nquality: set repository-local core.hooksPath to ${dirname(file)}.\nquality: no executable global pre-commit hook to chain.\n`;

		yield* runs("hooks", "install");
		yield* commitsEditsIn("feature", "Unformatted");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["finding", () => commitErrors(), expect.stringContaining(`${EDITED.path}  Is not formatted. Run \`quality fix ${EDITED.path}\`.`)],
			]),
		);

		yield* runsIn("feature", "hooks", "install");
		yield* outcomes([["second installation", () => stdout(), upToDate]]);

		yield* runsIn("feature", "hooks", "uninstall");
		yield* outcomes([
			["hook", () => hook(), "none"],
			["uninstallation", () => stdout(), `quality: removed the pre-commit hook at ${file}.\n`],
		]);

		yield* runs("hooks", "uninstall");
		yield* outcomes([["second uninstallation", () => stdout(), `quality: there is no pre-commit hook at ${file}.\n`]]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"a pre-commit hook that is not Quality's stays, with how to check commits from it, unless the author forces the installation",
	[ownHook(OWN_HOOK)],
	function* ({ hook, hookFile, hookScript, runs, stderr, stdout }) {
		const file = yield* hookFile();

		yield* runs("hooks", "install");
		yield* outcomes([
			["hook after installation", () => hookScript(), OWN_HOOK],
			[
				"warning",
				() => stderr(),
				`quality: kept ${file}: it is not quality's pre-commit hook, so quality does not check commits.\nhelp: call \`node_modules/.bin/quality hooks pre-commit\` from that hook, or replace it with \`quality hooks install --force\`.\n`,
			],
		]);

		yield* runs("hooks", "status");
		yield* outcomes([
			[
				"status",
				() => stderr(),
				`quality: the effective hooks path ${dirname(file)} does not run Quality's pre-commit hook.\nhelp: run \`quality hooks install\` to check commits.\n`,
			],
		]);

		yield* runs("hooks", "uninstall");
		yield* outcomes([
			["hook after uninstallation", () => hookScript(), OWN_HOOK],
			["reason", () => stderr(), `quality: kept ${file}: it is not quality's pre-commit hook.\n`],
		]);

		yield* runs("hooks", "install", "--force");
		yield* withMatchers((expect) =>
			outcomes([
				["hook after --force", () => hook(), "quality's"],
				["report", () => stdout(), expect.stringContaining(`quality: replaced ${file}, which was not quality's hook;`)],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"a commit in a linked worktree without its dependencies is refused and says how to go on",
	[hookInstalled(), linkedWorktree("fresh", { dependencies: false })],
	function* ({ commitErrors, commitOutcome, commitsIn, folder }) {
		const fresh = yield* folder("fresh");

		yield* commitsIn("fresh", "Unchecked");

		yield* outcomes([
			["commit", () => commitOutcome(), "rejected"],
			[
				"error",
				() => commitErrors(),
				`quality: cannot check this commit: ${fresh}/node_modules/.bin/quality does not exist.\nhelp: install the dependencies of this worktree, then commit again.\n`,
			],
		]);
	},
	CLI_TIMEOUT,
);
