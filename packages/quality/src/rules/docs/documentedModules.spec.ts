import { docsReferences } from "#rules/docs/references.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const MODULES = {
	"docs/guide.md": `# Guide

\`\`\`ts
import { makeRepository } from "@acme/lib/repository.ts";
import { makeRepository as build, type missingName } from "@acme/lib/repository.ts"; // reported: "@acme/lib/repository.ts" does not export missingName. Name an export of packages/lib/src/repository.ts, or the module that exports missingName.
import makeRepositoryByDefault from "@acme/lib/repository.ts"; // reported: "@acme/lib/repository.ts" has no default export. Import a named export of packages/lib/src/repository.ts, or the module whose default export you mean.
import { anything } from "@acme/lib/forwarded.ts";
import run from "@acme/tool/run.ts";
import { stop } from "@acme/tool/stop.ts"; // reported: "@acme/tool/stop.ts" names no module of @acme/tool.
import { main } from "@acme/app/main.ts";
import { start } from "@acme/app/start.ts"; // reported: "@acme/app/start.ts" names no module of @acme/app.
\`\`\`

\`\`\`js
import { lost } from "@acme/lib/lost.ts"; // reported: "@acme/lib/lost.ts" names no module of @acme/lib. Use the path of a module its package.json "exports" maps.
\`\`\`

- Call \`makeRepository\` from \`@acme/lib/repository.ts\`.
- Call \`nothing\` from \`@acme/lib/repository.ts\`. // reported: "@acme/lib/repository.ts" does not export nothing.
- Narrow a result with \`Rejection\` from \`@acme/lib/rejection.ts\`.
- Skip \`@acme/lib/gone.ts\`. // reported: "@acme/lib/gone.ts" names no module of @acme/lib.
- Skip \`@acme/lib/internal/secret.ts\`. // reported: "@acme/lib/internal/secret.ts" names no module of @acme/lib.`,
	"package.json": '{ "name": "tools", "private": true }',
	"packages/app/main.ts": "export const main = 1;",
	"packages/app/package.json": '{ "name": "@acme/app", "private": true }',
	"packages/lib/package.json": `{
	"name": "@acme/lib",
	"exports": { "./*.ts": { "@shivaedev/source": "./src/*.ts", "default": "./dist/*.js" }, "./internal/*": null }
}`,
	"packages/lib/README.md": `# @acme/lib

### API

| Module | Exports |
| --- | --- |
| \`repository.ts\` | \`makeRepository\` |
| \`absent.ts\` | \`absent\` | // reported: "@acme/lib/absent.ts" names no module of @acme/lib.`,
	"packages/lib/src/forwarded.ts": 'export { makeRepository } from "./repository.ts";',
	"packages/lib/src/internal/secret.ts": "export const hidden = 1;",
	"packages/lib/src/rejection.ts": "export interface Rejection { readonly reason: string }",
	"packages/lib/src/repository.ts": "export function makeRepository(): number { return 1; }",
	"packages/tool/package.json": '{ "name": "@acme/tool", "exports": { "./run.ts": "./src/run.ts" } }',
	"packages/tool/src/run.ts": "export default function run(): number { return 1; }",
	"packages/tool/src/stop.ts": "export const stop = 1;",
	"pnpm-workspace.yaml": "packages:\n  - packages/*",
};

ruleStory.it(
	"docs/references reports a documented module its package does not export and a documented name its module does not export",
	[repositoryShows(MODULES)],
	function* ({ check, marked }) {
		yield* check(docsReferences);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(MODULES));
	},
);
