import { expect } from "@effect/vitest";
import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { skills } from "#test/skills.ts";
import { selects } from "#test/traits.ts";

for (const [mistake, selection, advice] of [
	["selects nothing yet", undefined, 'Add the skills this repository uses, such as "shivaedevSkills": ["pr-description"].'],
	["writes one name instead of a list", "alpha", '"shivaedevSkills" must be a list of skill names.'],
	["misspells a skill", ["alpha", "betta"], "@shivaedev/skills 1.2.0 has no skill named betta. It ships: alpha, beta, gamma."],
] as const) {
	skills.it(
		`a repository that ${mistake} learns from sync what to write in its package.json, and nothing is copied`,
		[selects(selection)],
		function* ({ agentFolders, sync }) {
			const refusal = yield* sync();

			yield* outcomes([
				["refusal", () => Effect.succeed(refusal), expect.stringContaining(advice)],
				["skills in the repository", () => agentFolders(), {}],
			]);
		},
	);
}
