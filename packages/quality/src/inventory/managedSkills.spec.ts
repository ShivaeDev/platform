import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { SKILL_EXAMPLE, SKILL_MANIFEST } from "#test/skillDistribution.ts";
import { syncedSkills } from "#test/syncedSkills.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const LOCAL = ".agents/skills/guide-local/View.tsx";

repositoryStory.it(
	"skills that the skills tool synced stay as they are, while a skill written in the repository is linted and fixed",
	[qualityInstalled(), syncedSkills(), syncedSkills("apps/site"), repositoryHas({ content: `// TODO: finish\n${SKILL_EXAMPLE}`, path: LOCAL })],
	function* ({ reads, runs, skillsStatus, stdout }) {
		yield* runs("lint");
		yield* withMatchers((expect) =>
			outcomes([
				["finding in the local skill", () => stdout(), expect.stringContaining(LOCAL)],
				["synced skill", () => stdout(), expect.not.stringContaining("skills/guide/")],
			]),
		);

		yield* runs("fix");
		yield* withMatchers((expect) =>
			outcomes([
				["local skill", () => reads(LOCAL), expect.stringContaining("</div>;")],
				["synced example", () => reads(".agents/skills/guide/examples/View.tsx"), SKILL_EXAMPLE],
				["synced manifest", () => reads(".agents/skills/guide/package.json"), SKILL_MANIFEST],
				["synced example of an application", () => reads("apps/site/.agents/skills/guide/examples/View.tsx"), SKILL_EXAMPLE],
				["skills check", () => skillsStatus(), "in sync"],
			]),
		);
	},
	CLI_TIMEOUT,
);
