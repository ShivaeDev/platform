import { type Checker, IndexKind, type Type } from "@typescript/native/sync";
import { isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeOf } from "#compiler/symbols.ts";

function key(checker: Checker, type: Type): boolean {
	if (isUnionOrIntersection(type)) {
		return type.getTypes().some((part) => key(checker, part));
	}
	return [type, checker.getIndexTypeOfType(type, IndexKind.Number)].some(
		(held) => held !== undefined && propertyOf(held, "~effect/Context/Service") !== undefined,
	);
}

// A service's key, a list of keys, or an options object that holds one of them.
export function holdsKey(checker: Checker, type: Type): boolean {
	return (
		key(checker, type)
		|| (isUnionOrIntersection(type)
			? type.getTypes().some((part) => holdsKey(checker, part))
			: type.getProperties().some((property) => key(checker, typeOf(checker, property))))
	);
}
