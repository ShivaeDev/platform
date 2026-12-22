import { type Checker, IndexKind, type Type, TypeFlags } from "@typescript/native/sync";
import { isUnionOrIntersection } from "#compiler/nodes.ts";
import { propertyOf, typeOf } from "#compiler/symbols.ts";

const CALLERS = new Set(["SessionUser", "Subject", "Identity", "SessionUserWithProviderAccounts"]);

function data(checker: Checker, value: Type, seen: Set<Type>): boolean {
	if (seen.has(value)) {
		return true;
	}
	seen.add(value);
	if (value.flags & (TypeFlags.Any | TypeFlags.Unknown)) {
		return false;
	}
	if (
		value.flags
		& (TypeFlags.StringLike
			| TypeFlags.NumberLike
			| TypeFlags.BooleanLike
			| TypeFlags.ESSymbolLike
			| TypeFlags.BigIntLike
			| TypeFlags.Null
			| TypeFlags.Undefined
			| TypeFlags.Never)
	) {
		return true;
	}
	if (isUnionOrIntersection(value)) {
		return value.getTypes().every((part) => data(checker, part, seen));
	}
	if (propertyOf(value, "~effect/Context/Service") !== undefined || propertyOf(value, "~effect/Context") !== undefined) {
		return false;
	}
	if (propertyOf(value, "~effect/Effect") !== undefined) {
		return true;
	}
	if (value.getCallSignatures().length > 0 || value.getConstructSignatures().length > 0) {
		return false;
	}
	const element = checker.getIndexTypeOfType(value, IndexKind.Number);
	return element === undefined
		? value.getProperties().every((property) => data(checker, typeOf(checker, property), seen))
		: data(checker, element, seen);
}

export function callerContextData(checker: Checker, type: Type, name: string): boolean {
	return CALLERS.has(name) && data(checker, type, new Set());
}
