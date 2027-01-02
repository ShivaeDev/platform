import { globalNamedImports, isRenamed } from "#imports/effectNames.ts";
import { defineRule } from "#rule.ts";
import { syntaxFindings } from "#rules/stories/syntax.ts";

export const effectNames = defineRule({
	check: ({ sources }) =>
		syntaxFindings(
			sources.filter(({ text }) => text.includes('from "effect"')),
			(tree) => globalNamedImports(tree).filter(isRenamed),
			"Renames one of Effect's modules. Run `quality fix` with the file's path: it brings back its own name, as in import { Array } from \"effect\". Where the file also needs the global of that name, write Array.Array, Number.Number or String.String, which Effect exports for that.",
		),
	description:
		"Effect's modules that are named like a global, such as Array, Number and Record, are imported under their own names. `quality fix` renames them back.",
	id: "imports/effect-names",
	registrable: false,
});
