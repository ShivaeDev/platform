import { repositoryPaths } from "#rules/docs/repositoryPaths.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const PATHS = {
	"@types/shop.d.ts": "export {};",
	"CHANGELOG.md": "Moved `src/missing.ts`.",
	"docs/guide.md": `# Guide

Read \`src/main.ts\`, \`src/main.ts:12\`, \`src/\`, \`../src/main.ts\` and \`../src/main.ts#example\`, then \`./local/notes.txt\`.

- \`src/missing.ts\` // reported: Repository path "src/missing.ts" does not resolve to an existing path inside the repository. Use its current path, relative to this document (./ or ../) or the repository root.
- \`../src/missing.ts\` // reported: Repository path "../src/missing.ts"
- \`./missing.txt\` // reported: Repository path "./missing.txt"
- \`./local/missing.txt\` // reported: Repository path "./local/missing.txt"
- \`../../outside.txt\` // reported: Repository path "../../outside.txt"
- \`packages/<name>/src\`, \`src/*.ts\`, \`pnpm src/run.ts\`, \`https://example.com/src/file.ts\` and \`@shivaedev/service/defineService.ts\`

\`\`\`md
\`src/missing.ts\`
\`\`\``,
	"docs/local/notes.txt": "Notes",
	"README.md": "Clone it into `../`. The types come from `@types/node/index.d.ts`.",
	"src/main.ts": "export {};",
};

ruleStory.it(
	"docs/repository-paths reports a path in backticks that does not exist, and leaves examples, globs, commands, URLs and released changelogs alone",
	[repositoryShows(PATHS)],
	function* ({ check, marked }) {
		yield* check(repositoryPaths);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(PATHS));
	},
);
