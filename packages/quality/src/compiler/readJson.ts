import {
	type Expression,
	isArrayLiteralExpression,
	isExpressionStatement,
	isObjectLiteralExpression,
	isPropertyAssignment,
	isStringLiteral,
	SyntaxKind,
	type SourceFile as Tree,
} from "@typescript/native/ast";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";

export type Json =
	| { readonly _tag: "Object"; readonly line: number; readonly entries: ReadonlyMap<string, Json> }
	| { readonly _tag: "Array"; readonly line: number; readonly items: readonly Json[] }
	| { readonly _tag: "Value"; readonly line: number; readonly value: string | boolean | undefined };

export type JsonText =
	{ readonly _tag: "Parsed"; readonly json: Json; readonly value: unknown } | { readonly _tag: "Unreadable"; readonly reason: string };

const LITERALS: ReadonlyMap<SyntaxKind, boolean> = new Map([
	[SyntaxKind.TrueKeyword, true],
	[SyntaxKind.FalseKeyword, false],
]);

function toJson(tree: Tree, node: Expression): Json {
	const line = tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
	if (isObjectLiteralExpression(node)) {
		const entries = node.properties.flatMap((property) =>
			isPropertyAssignment(property) && isStringLiteral(property.name) ? [[property.name.text, toJson(tree, property.initializer)] as const] : [],
		);
		return { _tag: "Object", entries: new Map(entries), line };
	}
	if (isArrayLiteralExpression(node)) {
		return { _tag: "Array", items: node.elements.map((element) => toJson(tree, element)), line };
	}
	return { _tag: "Value", line, value: isStringLiteral(node) ? node.text : LITERALS.get(node.kind) };
}

// JSON with comments and trailing commas, as Biome and TypeScript read it. The tree gives the lines; it recovers from any mistake, so the mistakes come from the reader of config files.
export function readJson({ api }: Effect.Success<typeof initializeCompiler>) {
	return Effect.fn("Compiler.readJson")((text: string) =>
		Effect.sync((): JsonText => {
			const { config, error } = api.parseConfigFileTextToJson("/config.json", text);
			using lease = api.createSourceFile("/config.json", text);
			const [statement] = lease.sourceFile.statements;
			if (error !== undefined || statement === undefined || !isExpressionStatement(statement)) {
				return { _tag: "Unreadable", reason: error?.text.replace(/\.$/u, "") ?? "it is empty" };
			}
			return { _tag: "Parsed", json: toJson(lease.sourceFile, statement.expression), value: config };
		}),
	);
}
