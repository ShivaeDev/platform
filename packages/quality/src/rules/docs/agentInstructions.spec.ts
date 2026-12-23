import { agentLinks } from "#rules/docs/agentLinks.ts";
import { repositoryHas, repositoryLinks, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const MISSING = "Run `ln -s AGENTS.md CLAUDE.md` beside AGENTS.md.";

const REPLACE = "Replace CLAUDE.md with a symlink to the AGENTS.md file beside it, and keep the instructions in AGENTS.md.";

const INSTRUCTIONS = [
	"AGENTS.md",
	"apps/web/AGENTS.md",
	"apps/api/AGENTS.md",
	"apps/cli/AGENTS.md",
	"apps/cli/CLAUDE.md",
	"docs/parent/AGENTS.md",
].map((path) => ({
	content: "Instructions",
	path,
}));

ruleStory.it(
	"docs/agent-links accepts only a CLAUDE.md that is a symlink to the AGENTS.md beside it",
	[
		repositoryHas(...INSTRUCTIONS),
		repositoryLinks("CLAUDE.md", "AGENTS.md"),
		repositoryLinks("apps/web/CLAUDE.md", "./AGENTS.md"),
		repositoryLinks("docs/gone/CLAUDE.md", "missing.md"),
		repositoryLinks("docs/parent/CLAUDE.md", "../../AGENTS.md"),
		repositoryLinks("docs/sibling/CLAUDE.md", "AGENTS.md"),
	],
	function* ({ check }) {
		const findings = yield* check(agentLinks);

		yield* assertThat(
			findings.toSorted((left, right) => left.file.localeCompare(right.file)),
			(actual) =>
				actual.toEqual([
					{ file: "apps/api/AGENTS.md", message: MISSING },
					{ file: "apps/cli/CLAUDE.md", message: REPLACE },
					{ file: "docs/gone/CLAUDE.md", message: REPLACE },
					{ file: "docs/parent/CLAUDE.md", message: REPLACE },
					{ file: "docs/sibling/CLAUDE.md", message: REPLACE },
				]),
		);
	},
);
