import { isClassDeclaration, isVariableDeclaration } from "typescript/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "typescript/sync";
import { declarationsOf } from "#compiler/nodes.ts";
import { propertyOf } from "#compiler/symbols.ts";
import { serviceOrigin } from "#rules/effect/serviceOrigin.ts";

// An interface that extends a service's shape, such as a test clock, is a value and no key.
export function serviceKey(checker: Checker, target: TypeScriptSymbol): boolean {
	return (
		serviceOrigin(checker, target)
		&& (declarationsOf(target).some((declaration) => isVariableDeclaration(declaration) || isClassDeclaration(declaration))
			|| propertyOf(checker.getDeclaredTypeOfSymbol(target), "~effect/Context/Service") !== undefined)
	);
}
