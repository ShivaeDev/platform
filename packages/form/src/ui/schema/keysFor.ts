import type { SchemaAST } from "effect";
import { limitOf } from "#ui/schema/checks.ts";

// The number keys of an iPhone have no minus, so only an amount that is never below zero gets them.
export function keysFor(ast: SchemaAST.AST): Readonly<Record<string, string>> {
	const neverBelowZero = ["exclusiveMinimum", "minimum"].some((name) => Number(limitOf(ast, name)) >= 0);
	return neverBelowZero ? { inputmode: "decimal" } : {};
}
