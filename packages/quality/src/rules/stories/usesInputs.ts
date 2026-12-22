import { type BindingName, type Expression, isBindingElement, isIdentifier, type Node } from "@typescript/native/ast";
import type { Checker, Symbol as TypeScriptSymbol } from "@typescript/native/sync";
import { symbolAt, valueAt } from "#compiler/symbols.ts";
import { storyBody } from "#storyBody.ts";

export function storyUsesInputs(body: Expression, checker: Checker): boolean | undefined {
	const declaration = storyBody(body, checker);
	if (!(declaration !== undefined && "body" in declaration && declaration.body !== undefined)) {
		return undefined;
	}
	const inputs = new Set<TypeScriptSymbol>();
	function bind(name: BindingName | undefined): void {
		if (name === undefined) {
			return;
		}
		if (isIdentifier(name)) {
			const symbol = symbolAt(checker, name);
			if (symbol !== undefined) {
				inputs.add(symbol);
			}
		} else {
			for (const element of name.elements) {
				if (isBindingElement(element)) {
					bind(element.name);
				}
			}
		}
	}
	for (const parameter of declaration.parameters.slice(0, 2)) {
		bind(parameter.name);
	}
	function references(node: Node): boolean {
		if (isIdentifier(node)) {
			const symbol = valueAt(checker, node);
			if (symbol !== undefined && inputs.has(symbol)) {
				return true;
			}
		}
		return node.forEachChild(references) ?? false;
	}
	return references(declaration.body);
}
