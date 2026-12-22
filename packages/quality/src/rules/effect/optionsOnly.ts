import { type Checker, SymbolFlags, type Type } from "@typescript/native/sync";
import { typeOf } from "#compiler/symbols.ts";

export function optionsOnly(checker: Checker, type: Type): boolean {
	if (type.getCallSignatures().length > 0) {
		return false;
	}
	return type
		.getProperties()
		.every(
			(property) =>
				(property.flags & SymbolFlags.Optional) !== 0 && checker.getNonNullableType(typeOf(checker, property)).getCallSignatures().length === 0,
		);
}
