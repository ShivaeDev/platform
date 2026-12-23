import { Effect } from "effect";
import { plural } from "#report/plural.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { isDirective } from "#rules/comments/kinds.ts";
import { authoredCommentsIn, type SourceComment } from "#rules/comments/scan.ts";

const LIMIT = 2;

function continues(previous: SourceComment | undefined, comment: SourceComment): boolean {
	return (
		previous !== undefined
		&& previous.kind === "line"
		&& comment.kind === "line"
		&& previous.ownLine
		&& comment.ownLine
		&& comment.line === previous.endLine + 1
	);
}

function commentBlocks(comments: readonly SourceComment[]): readonly SourceComment[] {
	return comments.filter((comment, index) => !continues(comments[index - 1], comment));
}

function overCap(file: SourceFile, comments: readonly SourceComment[]): readonly Finding[] {
	const blocks = commentBlocks(comments.filter((comment) => !isDirective(comment)));
	const first = blocks[LIMIT];
	return first === undefined
		? []
		: [
				{
					count: blocks.length - LIMIT,
					file: file.path,
					line: first.line,
					message: `${plural(blocks.length, "comment", "comments")} against a limit of ${LIMIT}. Delete the one that explains least; do not join them.`,
					threshold: LIMIT,
				},
			];
}

export const maxPerFile = defineRule({
	check: ({ sources }) => Effect.map(authoredCommentsIn(sources), (found) => found.flatMap(([file, comments]) => overCap(file, comments))),
	description:
		"A file that needs more than a few comments does too much, or its comments narrate the code. Delete the comments that restate the code, then split the file.",
	id: "comments/max-per-file",
});
