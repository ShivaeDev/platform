import { type Expression, type Identifier, isVariableDeclaration } from "typescript/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "typescript/sync";
import { symbolAt } from "#compiler/symbols.ts";

// The value that a name was declared with. Each name is followed once, so a walk over names that refer to each other ends.
export function initializerOf(checker: Checker, name: Identifier, seen: Set<TypeScriptSymbol>): Expression | undefined {
	const symbol = symbolAt(checker, name);
	if (symbol === undefined || seen.has(symbol)) {
		return undefined;
	}
	seen.add(symbol);
	const declaration = symbol.valueDeclaration?.resolve();
	return declaration !== undefined && isVariableDeclaration(declaration) ? declaration.initializer : undefined;
}
