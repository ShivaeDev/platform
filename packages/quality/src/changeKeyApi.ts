import {
	type Expression,
	isElementAccessExpression,
	isPropertyAccessExpression,
	isVariableDeclaration,
	type Node,
	SyntaxKind,
} from "@typescript/native/ast";
import type { Checker, NodeHandle, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { declarationsAt } from "#compiler/nodes.ts";
import { symbolAt, targetOf } from "#compiler/symbols.ts";
import { unwrapped } from "#ts7/rules/stories/syntax.ts";

export type ChangeKeyApi = "name" | "keys" | "mutation";

export const NAMES_CHANGES = /[iI]nvalidat|mutation|recordKey|readKeys/u;

const TRANSACT = /\/(?:@shivaedev\/)?sql\/(?:src|dist)\/transact\.(?:d\.)?ts$/iu;
const KEYS = /\/(?:@shivaedev\/)?changes\/(?:src|dist)\/keys\.(?:d\.)?ts$/iu;
const REACTIVITY = /\/effect\/(?:src|dist(?:\/dts)?)\/reactivity\/Reactivity\.(?:d\.)?ts$/iu;

function declaredApi({ kind, path }: NodeHandle, name: string): ChangeKeyApi | undefined {
	if (TRANSACT.test(path) && name === "invalidateOnCommit") {
		return "keys";
	}
	if (KEYS.test(path)) {
		if (["recordKey", "collectionInvalidationKeys"].includes(name)) {
			return "name";
		}
		return ["invalidationKeys", "readKeys"].includes(name) ? "keys" : undefined;
	}
	if (REACTIVITY.test(path)) {
		if (["invalidate", "invalidateUnsafe"].includes(name)) {
			return "keys";
		}
		if (name === "mutation") {
			return kind === SyntaxKind.PropertySignature ? "keys" : "mutation";
		}
	}
	return undefined;
}

function reference(value: Expression): Node {
	if (isPropertyAccessExpression(value)) {
		return value.name;
	}
	return isElementAccessExpression(value) ? value.argumentExpression : value;
}

export function changeKeyApi(checker: Checker, expression: Expression, seen = new Set<TypeScriptSymbol>()): ChangeKeyApi | undefined {
	const named = symbolAt(checker, reference(unwrapped(expression)));
	const symbol = named === undefined ? undefined : targetOf(checker, named);
	if (symbol === undefined || seen.has(symbol)) {
		return undefined;
	}
	seen.add(symbol);
	const declared = symbol.declarations.flatMap((handle) => declaredApi(handle, symbol.name) ?? [])[0];
	if (declared !== undefined) {
		return declared;
	}
	const aliased = declarationsAt(symbol, (path) => !path.includes("/node_modules/")).find(isVariableDeclaration)?.initializer;
	return aliased === undefined ? undefined : changeKeyApi(checker, aliased, seen);
}
