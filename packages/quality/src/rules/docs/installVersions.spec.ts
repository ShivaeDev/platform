import { docsUnversionedInstalls } from "#rules/docs/unversionedInstalls.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const INSTALLS = {
	"CHANGELOG.md": "- Install with `pnpm add effect@4.0.4`.",
	"README.md": `# Tools

Run \`npm install -D vitest@^5 typescript\` first. // reported: "vitest@^5" pins a version in an install command. Name the package alone, vitest: its manifest's version ranges decide what installs

\`\`\`sh
pnpm add @acme/lib effect@4.0.5 // reported: "effect@4.0.5" pins a version in an install command. Name the package alone, effect:
pnpm add @acme/lib effect
pnpm dlx @acme/create@latest my-app
\`\`\`

\`\`\`ts
const command = "pnpm add effect@4.0.5";
\`\`\``,
};

ruleStory.it(
	"docs/unversioned-installs reports a version in an install command, and leaves dist-tags, program code and released changelogs alone",
	[repositoryShows(INSTALLS)],
	function* ({ check, marked }) {
		yield* check(docsUnversionedInstalls);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(INSTALLS));
	},
);
