import { Effect } from "effect";
import { defineRule } from "#rule.ts";
import { isDirective, isJsdoc } from "#rules/comments/kinds.ts";
import { authoredCommentsIn } from "#rules/comments/scan.ts";

export const noJsdoc = defineRule({
	check: ({ sources }) =>
		Effect.map(authoredCommentsIn(sources), (found) =>
			found.flatMap(([file, comments]) =>
				comments
					.filter((comment) => isJsdoc(comment) && !isDirective(comment))
					.map((comment) => ({ file: file.path, line: comment.line, message: "JSDoc block." })),
			),
		),
	description: "Names and types already say what a JSDoc block repeats. Delete it, and keep a reason the code cannot show as a short // comment.",
	id: "comments/no-jsdoc",
});
