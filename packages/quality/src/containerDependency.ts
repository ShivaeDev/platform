import { type Checker, type Type, TypeFlags } from "@typescript/native/sync";
import { declaredAt, isUnionOrIntersection } from "#compiler/nodes.ts";
import { typeOf } from "#compiler/symbols.ts";
import type { serviceTypes } from "#rules/effect/serviceTypes.ts";

const NATIVE =
	/\/effect\/(?:src|dist(?:\/dts)?)\/(?:Ref|SynchronizedRef|ScopedRef|Cache|ScopedCache|Deferred|Queue|PubSub|HashMap|HashSet)\.(?:d\.)?ts$/iu;
const COLLECTIONS = new Set(["Map", "ReadonlyMap", "Set", "ReadonlySet", "Array", "ReadonlyArray"]);
// A cache built with requireServicesAt: "lookup" names its lookup's services as R, and each get provides them from the caller.
const LOOKUP_REQUIREMENTS = new Set(["Cache", "ScopedCache"]);

function container(type: Type): boolean {
	const symbol = type.getSymbol();
	return declaredAt(symbol, NATIVE) || (COLLECTIONS.has(symbol?.name ?? "") && declaredAt(symbol, /\/lib\.[^/]+\.d\.ts$/iu));
}

export function containerDependency(checker: Checker, type: Type, services: ReturnType<typeof serviceTypes>, seen = new Set<Type>()): boolean {
	if (seen.has(type) || !(type.flags & (TypeFlags.Object | TypeFlags.Union | TypeFlags.Intersection)) || services.computation(type)) {
		return false;
	}
	seen.add(type);
	if (isUnionOrIntersection(type)) {
		return type.getTypes().some((part) => containerDependency(checker, part, services, seen));
	}
	if (container(type) && type.isTypeReference()) {
		const held = checker.getTypeArguments(type);
		return (LOOKUP_REQUIREMENTS.has(type.getSymbol()?.name ?? "") ? held.slice(0, 3) : held).some(
			(argument) => services.carries(argument) || containerDependency(checker, argument, services, seen),
		);
	}
	return (
		type.getCallSignatures().length === 0
		&& type.getProperties().some((property) => containerDependency(checker, typeOf(checker, property), services, seen))
	);
}
