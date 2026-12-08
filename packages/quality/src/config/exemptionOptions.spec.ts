import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { exceptionStory, repositoryHas } from "#test/exceptionStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { withMatchers } from "#testing/assertThat.ts";

const SOURCE = { content: "export function value() { return 1; }\n", path: "src/value.ts" };

for (const [rule, option] of [
	["boundaries/node-env", "owners"],
	["boundaries/auth-sql", "owners"],
	["boundaries/http-status", "edge"],
	["files/named-after-export", "toolOwned"],
	["files/other-names", "toolOwned"],
	["files/folder-names", "toolOwned"],
] as const) {
	exceptionStory.it(
		`quality refuses ${rule} ${option}, because exceptions are the one way to let a file break a rule`,
		[
			repositoryHas(
				config(
					JSON.stringify({
						rules: { [rule]: { options: { [option]: [{ glob: "src/value.ts", reason: "This module owns the job." }] } } },
						sources: ["src"],
					}),
				),
				SOURCE,
			),
		],
		function* ({ outcome, runs, stderr }) {
			yield* runs("lint");

			yield* withMatchers((expect) =>
				outcomes([
					["exit", () => outcome(), "invalid"],
					["problem", () => stderr(), expect.stringContaining(rule)],
				]),
			);
		},
		CLI_TIMEOUT,
	);
}
