import { type Checker, type Type, TypeFlags } from "@typescript/native/sync";
import { propertyOf, typeOf } from "#compiler/symbols.ts";

export function nonEmptyContext(checker: Checker, context: Type): boolean {
	const variance = propertyOf(context, "_Services");
	const parameter = variance === undefined ? undefined : typeOf(checker, variance).getCallSignatures()[0]?.getParameters()[0];
	if (parameter === undefined) {
		return false;
	}
	const required = typeOf(checker, parameter);
	return !((checker.getBaseConstraintOfType(required) ?? required).flags & TypeFlags.Never);
}
