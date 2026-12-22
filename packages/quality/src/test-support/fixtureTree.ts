import rawTrees from "#test/fixtures/import-trees.json" with { type: "json" };
import type { SeedFile } from "#testing/adapters/tree.ts";

export interface Fixture {
	readonly files: readonly SeedFile[];
	readonly story: string;
}

const STORIES = {
	aliases:
		"a core package that imports better-auth, @trpc/server, hast and @demo/kit through a package.json alias, a tsconfig path, a relative path and types-only packages",
	cycle: "src/a.ts, src/b.ts and src/c.ts, which import each other at runtime, and src/lazy.ts, which imports itself lazily",
	empty: "only Markdown files",
	fence:
		"a game package whose play, run and words modules import the cms, simulation and vocabulary packages, beside game tests that make the same imports",
	nested: "a game module that imports a cms test fixture with its own package.json",
	resolution:
		"src/main.ts, which imports through a tsconfig path, a package.json import and the @demo/shared workspace package, and imports a JSON file, a stylesheet, an image with a query, a module on demand, a package that is not installed and a file that is missing",
	typeCycle: "modules that import each other only through import type, export type and a type query",
} as const;

export type TreeName = keyof typeof STORIES;

const trees: Readonly<Record<TreeName, readonly SeedFile[]>> = rawTrees;

export function fixtureTree(name: TreeName): Fixture {
	return { files: trees[name], story: STORIES[name] };
}
