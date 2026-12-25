import type { Node } from "typescript/ast";
import { type Checker, TypeFlags } from "typescript/sync";
import { typeAt, typesOf } from "#compiler/symbols.ts";

const PLAIN = TypeFlags.StringLike | TypeFlags.NumberLike | TypeFlags.BooleanLike;

// A state or a token key has nothing to call, while an engine, a layer, an Effect and a promise do.
export function buildsData(call: Node, checker: Checker): boolean {
	const type = typeAt(checker, call);
	if ((type.flags & (TypeFlags.Object | TypeFlags.Intersection)) === 0) {
		return (type.flags & PLAIN) !== 0;
	}
	return [type, ...typesOf(checker, checker.getPropertiesOfType(type))].every((part) => part.getCallSignatures().length === 0);
}
