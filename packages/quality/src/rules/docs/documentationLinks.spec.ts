import { docsReferences } from "#rules/docs/references.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const LINKS = {
	"AGENTS.md": '# Agents\n\nRead [the handbook](docs/handbook.md). // reported: "docs/handbook.md" links to docs/handbook.md, which does not exist.',
	"CHANGELOG.md": "# Changelog\n\n- Moved [the guide](docs/old.md).",
	"docs/guide.md": `# Guide

## Set up once

Start [here](#set-up-once).
Finish with [tear down](#teardown). // reported: "#teardown" links to the heading #teardown, which docs/guide.md does not have. Link to a current heading; GitHub forms its anchor from the heading text.
Read [the old page](./removed.md). // reported: "./removed.md" links to docs/removed.md, which does not exist. Link to the file's current path, or remove the link.
Compare [a sibling project](../../elsewhere.md). // reported: "../../elsewhere.md" leaves the repository. Link to a file inside it, or use an absolute URL.
Compare [the web](https://example.com/guide).

Read [the library](../packages/lib/README.md#using-it).
Read [the library](https://github.com/acme/tools/tree/main/packages/lib#using-it).
Read [all of the library](https://github.com/acme/tools/tree/main/packages/lib#readme).
See [the library](https://github.com/acme/tools/tree/main/packages/lib#set-it-up). // reported: links to the heading #set-it-up, which packages/lib/README.md does not have.
See [the moved guide](https://github.com/acme/tools/blob/main/docs/old.md). // reported: links to docs/old.md, which does not exist.
See [its release](https://github.com/acme/tools/blob/v1.0.0/docs/old.md).
See [its commit](https://github.com/acme/tools/blob/0123abc/docs/old.md).

<img src="images/diagram.png" alt="Diagram"> // reported: links to docs/images/diagram.png, which does not exist.
[archive]: ./archive.md // reported: links to docs/archive.md, which does not exist.
Write \`[a link](nowhere.md)\` literally.

\`\`\`md
[an example](example.md)
\`\`\``,
	"package.json": '{ "name": "tools", "private": true, "repository": "github:acme/tools" }',
	"packages/app/package.json": '{ "name": "@acme/app", "private": true }',
	"packages/app/README.md": "# App\n\nRead [the guide](../../docs/guide.md).",
	"packages/lib/package.json": '{ "name": "@acme/lib" }',
	"packages/lib/README.md": `# @acme/lib

## Using it

Read [the source](src/repository.ts).
Read [the guide](../../docs/guide.md#guide). // reported: "../../docs/guide.md#guide" leaves its package, and npm shows packages/lib/README.md without the repository around it. Use an absolute URL, such as https://github.com/acme/tools/blob/HEAD/docs/guide.md#guide.`,
	"packages/lib/src/repository.ts": "export {};",
	"pnpm-workspace.yaml": "packages:\n  - packages/*",
};

ruleStory.it(
	"docs/references reports a link to a missing file or heading and one that leaves its repository or published package, once per document",
	[repositoryShows(LINKS), repositoryLinks("CLAUDE.md", "AGENTS.md")],
	function* ({ check, marked }) {
		yield* check(docsReferences);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(LINKS));
	},
);
