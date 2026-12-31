# Rules for one repository

A local rule checks something that only your repository cares about. A rule that other repositories would want too belongs in Quality itself, and a forbidden import is a [fence](../README.md#declare-a-boundary).

## Write it

```ts
import { defineRule } from "@shivaedev/quality/rule.ts";

export const noDraft = defineRule({
	check: ({ sources }) =>
		sources.flatMap(({ lines, path }) =>
			lines.flatMap((text, index) => (text.includes('"draft"') ? [{ file: path, line: index + 1, message: "Replace draft before merging." }] : [])),
		),
	description: "Text that customers see is finished before it merges.",
	id: "local/no-draft",
});
```

Register it with `defineConfig({ local: [noDraft] })`. It then runs in every lint, with the same baseline and exceptions as every other rule. The message is all that the next person sees, so let it say what to do.

A check gets the source files in `sources`, all paths in `files`, and `readText(path)` for any other file. It returns the findings, or an Effect of them:

```ts
import { Effect } from "effect";
import { defineRule } from "@shivaedev/quality/rule.ts";

export const hasChangelog = defineRule({
	check: ({ readText }) =>
		Effect.gen(function* () {
			const text = yield* readText("CHANGELOG.md");
			return text === undefined ? [{ file: "CHANGELOG.md", message: "Is missing. Write what changed for the people who use this." }] : [];
		}),
	description: "Every release says what changed.",
	id: "local/has-changelog",
});
```

- `description` is printed above the findings. Keep it to a sentence or two; what follows a blank line, such as the cases that the rule accepts, is printed only with `--rule`.
- `registrable: false` refuses exceptions in the config.
- `depth: "deep"` runs the rule only in CI and with `--full`. Use it for a check that takes seconds.
- `subject` on a finding names the thing it is about, so that an exception can allow one of several in a file.
- `count` and `threshold` on a finding are for a limit: how far over it the file is, and the limit.

## Read syntax or types

Yield the `Compiler`. `sourceTrees(files)` gives the syntax tree of each file, and `packageProgram(root, directory, files)` gives a program with types:

```ts
import { join } from "node:path";
import { TypeFlags } from "typescript/sync";
import { Effect } from "effect";
import { Compiler } from "@shivaedev/quality/compiler/service.ts";
import { defineRule } from "@shivaedev/quality/rule.ts";

export const noAnyExports = defineRule({
	check: ({ root, sources }) =>
		Effect.gen(function* () {
			const compiler = yield* Compiler;
			const { checker, program } = yield* compiler.packageProgram(root, ".", sources);
			return sources.flatMap((file) => {
				const source = program.getSourceFile(join(root, file.path));
				const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
				return (module === undefined ? [] : checker.getExportsOfModule(module))
					.filter((exported) => (checker.getTypeOfSymbol(exported).flags & TypeFlags.Any) !== 0)
					.map((exported) => ({ file: file.path, message: `Exports ${exported.name} typed as any. Give it a type.`, subject: exported.name }));
			});
		}).pipe(Effect.scoped),
	description: "Every export has a known type.",
	id: "local/no-any-exports",
});
```

In a workspace, call `packageProgram` once for each package. The repository has to list `"typescript": "<version>"` itself, with the version that Quality depends on.

## Test it

Show the rule a small project. A line that it must report ends in `// reported`, and words after a colon are part of the message:

```ts
import { expect } from "vitest";
import { makeRuleStory } from "@shivaedev/quality/testing/ruleStory.ts";
import { noDraft } from "#quality/noDraft.ts";

const ruleStory = makeRuleStory();

const SHOP = {
	"src/cart.ts": `export const title = "draft"; // reported: Replace draft before merging.
export const label = "Your cart";
`,
	"src/orders.ts": 'export const title = "draft"; // reported\n',
};

ruleStory.it("draft text asks the author for a replacement", [ruleStory.repositoryShows(SHOP)], function* ({ check, marked }) {
	yield* check(noDraft);

	expect(yield* marked()).toEqual(SHOP);
});
```

A line that the rule leaves alone is as important as one that it reports.
