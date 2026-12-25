import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { hookInstalled, linkedWorktree, ownHook, withoutConfig } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const EDITED = { content: "export function value(): number {\nreturn 1;\n}\n", path: "src/value.ts" };
const OWN_HOOK = "#!/bin/sh\nmake check\n";

checkoutStory.it(
	"the hook that quality setup wrote from one worktree checks the commits of every worktree, also in a project without a config",
	[withoutConfig(), linkedWorktree("feature", { files: [EDITED] }), linkedWorktree("other")],
	function* ({ commitErrors, commitOutcome, commitsEditsIn, runsIn }) {
		yield* runsIn("other", "setup");
		yield* commitsEditsIn("feature", "Unformatted");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["finding", () => commitErrors(), expect.stringContaining(`${EDITED.path}  Is not formatted. Run \`quality fix ${EDITED.path}\`.`)],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"a pre-commit hook that is not Quality's stays, with how to check commits from it",
	[ownHook(OWN_HOOK)],
	function* ({ hookFile, hookScript, runs, stderr }) {
		const file = yield* hookFile();

		yield* runs("setup");

		yield* outcomes([
			["hook", () => hookScript(), OWN_HOOK],
			[
				"warning",
				() => stderr(),
				`quality: kept ${file}: it is not quality's pre-commit hook, so quality does not check commits.\nhelp: call \`node_modules/.bin/quality hooks pre-commit\` from that hook, or delete it and run \`quality setup\` again.\n`,
			],
		]);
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
