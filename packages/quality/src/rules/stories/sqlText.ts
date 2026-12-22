import {
	isCallExpression,
	isStringLiteralLikeNode,
	isTaggedTemplateExpression,
	isTemplateExpression,
	type Node,
	type SourceFile,
} from "@typescript/native/ast";
import { Effect } from "effect";
import { Compiler } from "#compiler/service.ts";
import { lineOf } from "#imports/sites.ts";
import { FilesystemFailure } from "#inventory/filesystem.ts";
import type { RuleInputs } from "#rule.ts";

export interface SqlText {
	readonly file: string;
	readonly line: number;
	readonly text: string;
}

const SQL_START =
	/^\s*(?:select|with|insert\s+into|update\s+\S+\s+set|delete\s+from|truncate|(?:alter|create|drop)\s+(?:unique\s+)?(?:index|table))\b/iu;
const SQL_TAG = /^sql(?:\.unsafe)?$/u;

function wordsOf(node: Node): string | undefined {
	if (isStringLiteralLikeNode(node)) {
		return node.text;
	}
	return isTemplateExpression(node) ? node.getText().slice(1) : undefined;
}

function sqlTagged({ parent }: Node): boolean {
	const tag = isTaggedTemplateExpression(parent) ? parent.tag : undefined;
	const callee = isCallExpression(parent) ? parent.expression : tag;
	return callee !== undefined && SQL_TAG.test(callee.getText());
}

function queriesIn(file: string, source: SourceFile): readonly SqlText[] {
	const queries: SqlText[] = [];
	function visit(node: Node): void {
		const text = wordsOf(node);
		if (text !== undefined && (sqlTagged(node) || SQL_START.test(text))) {
			queries.push({ file, line: lineOf(source, node), text });
		}
		node.forEachChild(visit);
	}
	visit(source);
	return queries;
}

const sqlFile = Effect.fn("Stories.sqlFile")(function* (inputs: RuleInputs, file: string) {
	const text = yield* inputs.readText(file);
	if (text === undefined) {
		return yield* new FilesystemFailure({ message: `Cannot read SQL file ${file}. Restore the file or repair its read permissions.`, path: file });
	}
	return { file, line: 1, text };
});

export const sqlTexts = Effect.fn("Stories.sqlTexts")(function* (inputs: RuleInputs) {
	const compiler = yield* Compiler;
	const code = [...(yield* compiler.sourceTrees(inputs.sources))].flatMap(([file, tree]) => queriesIn(file.path, tree));
	const sql = yield* Effect.forEach(
		inputs.files.filter((file) => file.endsWith(".sql")),
		(file) => sqlFile(inputs, file),
		{ concurrency: "unbounded" },
	);
	return [...code, ...sql];
});
