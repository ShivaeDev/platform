import type { CallExpression, Node } from "@typescript/native/ast";
import type { Checker, Type } from "@typescript/native/sync";
import { declarationsOf, isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeOf } from "#compiler/symbols.ts";

export function callbackEscapes(checker: Checker, call: CallExpression, callback: Node): boolean {
	const seen = new Set<Type>();
	function exposed(type: Type): boolean {
		if (seen.has(type) || ["~effect/Effect", "~effect/Stream", "~effect/Layer"].some((brand) => propertyOf(type, brand) !== undefined)) {
			return false;
		}
		seen.add(type);
		if (isUnionOrIntersection(type)) {
			return type.getTypes().some(exposed);
		}
		if (
			type
				.getCallSignatures()
				.some((signature) =>
					signature.getParameters().some((parameter) => declarationsOf(parameter).some((declaration) => declaration.parent === callback)),
				)
		) {
			return true;
		}
		return (
			checker.getIndexInfosOfType(type).some((index) => exposed(index.valueType))
			|| type
				.getProperties()
				.some(
					(property) =>
						declarationsOf(property).some((declaration) => declaration.getSourceFile() === callback.getSourceFile())
						&& exposed(typeOf(checker, property)),
				)
		);
	}
	return exposed(checker.getTypeAtLocation(call));
}
