import { Effect, Schema } from "effect";
import { plural } from "#report/plural.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { isDirective, isPragma, Pragmas } from "#rules/comments/kinds.ts";
import { authoredCommentsIn, type SourceComment } from "#rules/comments/scan.ts";

const MaxPerFileOptions = Schema.Struct({
	allow: Pragmas,
	max: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0), Schema.isLessThanOrEqualTo(2)).pipe(Schema.withDecodingDefaultKey(Effect.succeed(2))),
});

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

function overCap(file: SourceFile, comments: readonly SourceComment[], max: number, allow: readonly string[]): readonly Finding[] {
	const counted = comments.filter((comment) => !(isDirective(comment) || isPragma(comment, allow)));
	const blocks = commentBlocks(counted);
	const first = blocks[max];
	return first === undefined
		? []
		: [
				{
					count: blocks.length - max,
					file: file.path,
					line: first.line,
					message: `${plural(blocks.length, "comment", "comments")} against a limit of ${max}. Delete the one that explains least; do not join them.`,
					threshold: max,
				},
			];
}

export const maxPerFile = defineRule({
	check: ({ options, sources }) =>
		Effect.map(authoredCommentsIn(sources), (found) => found.flatMap(([file, comments]) => overCap(file, comments, options.max, options.allow))),
	description:
		"A file that needs more than a few comments does too much, or its comments narrate the code. Delete the comments that restate the code, then split the file.",
	id: "comments/max-per-file",
	options: Schema.toStandardSchemaV1(MaxPerFileOptions, { parseOptions: { errors: "all", onExcessProperty: "error" } }),
});
