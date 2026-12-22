import { getCombinedModifierFlags, isCallExpression, isTypeReferenceNode, ModifierFlags, type SignatureDeclaration } from "@typescript/native/ast";
import type { Checker } from "@typescript/native/sync";
import { signatureDeclaration } from "#compiler/nodes.ts";
import { propertyOf, symbolAt, targetOf } from "#compiler/symbols.ts";
import { returnValues } from "#ts7/rules/stories/returnValues.ts";

function declaredLayer(checker: Checker, declaration: SignatureDeclaration | undefined): boolean {
	const type = declaration?.type;
	if (type === undefined || !isTypeReferenceNode(type)) {
		return false;
	}
	const symbol = symbolAt(checker, type.typeName);
	if (symbol === undefined) {
		return false;
	}
	const target = targetOf(checker, symbol);
	return propertyOf(checker.getDeclaredTypeOfSymbol(target), "~effect/Layer") !== undefined;
}

export function layerConstructor(checker: Checker, declaration: SignatureDeclaration): boolean {
	if (declaredLayer(checker, declaration)) {
		return true;
	}
	if (getCombinedModifierFlags(declaration) & ModifierFlags.Async || ("asteriskToken" in declaration && declaration.asteriskToken !== undefined)) {
		return false;
	}
	const returns = returnValues(declaration);
	// Native Layer constructors declare the result independently of their inputs;
	// resolving their instantiated result can expand an entire application graph.
	return (
		returns.length > 0
		&& returns.every((value) => {
			if (value === undefined || !isCallExpression(value)) {
				return false;
			}
			const signatures = checker.getTypeAtLocation(value.expression).getCallSignatures();
			return signatures.length > 0 && signatures.every((signature) => declaredLayer(checker, signatureDeclaration(signature)));
		})
	);
}
