import {
	type CommentRange,
	getLeadingCommentRanges,
	getTrailingCommentRanges,
	type Node,
	SyntaxKind,
	type SourceFile as TypeScriptSourceFile,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import type { SourceFile } from "#rule.ts";

export interface SourceComment {
	readonly body: readonly string[];
	readonly endLine: number;
	readonly kind: "block" | "line";
	readonly line: number;
	readonly ownLine: boolean;
	readonly text: string;
}

const DECLARATION = /\.d\.[cm]?ts$/u;

function commentRanges(source: TypeScriptSourceFile): readonly CommentRange[] {
	const ranges = new Map<number, CommentRange>();
	const jsxText: Node[] = [];
	function add(found: readonly CommentRange[] | undefined) {
		for (const range of found ?? []) {
			ranges.set(range.pos, range);
		}
	}
	function visit(node: Node) {
		if (node.kind === SyntaxKind.JsxText) {
			jsxText.push(node);
		}
		add(getLeadingCommentRanges(source.text, node.pos));
		add(getTrailingCommentRanges(source.text, node.end));
		for (const child of node.getChildren(source)) {
			visit(child);
		}
	}
	visit(source);
	return [...ranges.values()]
		.filter((range) => !jsxText.some((text) => range.pos >= text.pos && range.pos < text.end))
		.sort((left, right) => left.pos - right.pos);
}

export function bodyOf(kind: SourceComment["kind"], text: string): readonly string[] {
	return kind === "line"
		? [text.slice(2).trim()]
		: text
				.slice(2, -2)
				.split("\n")
				.map((line) => line.trim().replace(/^\*(?=\s|$)\s*/u, ""));
}

function toComment(source: TypeScriptSourceFile, range: CommentRange): SourceComment {
	const kind = range.kind === SyntaxKind.SingleLineCommentTrivia ? "line" : "block";
	const text = source.text.slice(range.pos, range.end);
	const start = source.getLineAndCharacterOfPosition(range.pos);
	const lineStart = source.getPositionOfLineAndCharacter(start.line, 0);
	return {
		body: bodyOf(kind, text),
		endLine: source.getLineAndCharacterOfPosition(range.end).line + 1,
		kind,
		line: start.line + 1,
		ownLine: source.text.slice(lineStart, range.pos).trim() === "",
		text,
	};
}

const MARKER = /\/[/*]/u;
const TOGETHER = 200;

// The files are scanned in groups, so a run never holds the trees of every source at once.
export const commentsIn = Effect.fn("Comments.commentsIn")(function* (files: readonly SourceFile[]) {
	const compiler = yield* Compiler;
	const scanned = files.filter((file) => !DECLARATION.test(file.path) && MARKER.test(file.text));
	const comments: (readonly [SourceFile, readonly SourceComment[]])[] = [];
	for (let start = 0; start < scanned.length; start += TOGETHER) {
		for (const [file, tree] of yield* compiler.sourceTrees(scanned.slice(start, start + TOGETHER))) {
			comments.push([file, commentRanges(tree).map((range) => toComment(tree, range))]);
		}
	}
	return comments;
});
