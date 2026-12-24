import { Effect } from "effect";
import {
	type CommentRange,
	getLeadingCommentRanges,
	getTrailingCommentRanges,
	type Node,
	SyntaxKind,
	type SourceFile as TypeScriptSourceFile,
} from "typescript/ast";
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

const MARKER = /\/[/*]/u;

const MARKERS = /\/[/*]/gu;

const DECLARATION = /\.d\.[cm]?ts$/u;

function commentRanges(source: TypeScriptSourceFile): readonly CommentRange[] {
	const ranges = new Map<number, CommentRange>();
	const jsxText: Node[] = [];
	const markers = [...source.text.matchAll(MARKERS)].map((marker) => marker.index);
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
		// The compiler scans the text of a node again to list its tokens, so a node without a comment is not opened.
		if (markers.some((marker) => marker >= node.pos && marker < node.end)) {
			for (const child of node.getChildren(source)) {
				visit(child);
			}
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

const scanned = new WeakMap<SourceFile, readonly SourceComment[]>();

export const commentsIn = Effect.fn("Comments.commentsIn")(function* (files: readonly SourceFile[]) {
	const unread = files.filter((file) => !scanned.has(file) && MARKER.test(file.text));
	const compiler = yield* Compiler;
	for (const [file, tree] of yield* compiler.sourceTrees(unread)) {
		scanned.set(
			file,
			commentRanges(tree).map((range) => toComment(tree, range)),
		);
	}
	return files.map((file) => [file, scanned.get(file) ?? []] as const);
});

export function authoredCommentsIn(files: readonly SourceFile[]) {
	return commentsIn(files.filter((file) => !DECLARATION.test(file.path)));
}
