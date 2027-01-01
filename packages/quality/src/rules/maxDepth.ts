import { defineRule, type Finding, type SourceFile } from "#rule.ts";

const DECLARATION = /\.d\.[cm]?ts$/u;
// A function that is handed `h`, or an app's own kind of part, imports nothing of Effect UI.
const DRAWS = /\.children\(/u;
const REPAIR = "Extract a named function, component or constant.";

// The formatter spends two tabs on each element of Effect UI and one on an element of React.
const SCREEN = {
	message: `Indentation is 12+ tabs deep. ${REPAIR} A row of a list becomes a function that takes h and the row.`,
	tooDeep: /^\t{12,}/u,
};
const CODE = { message: `Indentation is 8+ tabs deep. ${REPAIR}`, tooDeep: /^\t{8,}/u };

function findingsOf({ lines, path, text }: SourceFile): readonly Finding[] {
	const { message, tooDeep } = DRAWS.test(text) ? SCREEN : CODE;
	return lines.flatMap((line, index) => (tooDeep.test(line) ? [{ file: path, line: index + 1, message }] : []));
}

export const maxDepth = defineRule({
	check: ({ sources }) => sources.filter((file) => !DECLARATION.test(file.path)).flatMap(findingsOf),
	description:
		"Extract a named function, component or, for data, a constant before indentation reaches eight tabs, or twelve in a file that draws with Effect UI.",
	id: "nesting/max-depth",
});
