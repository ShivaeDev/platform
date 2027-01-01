import type { Checker, Type } from "typescript/sync";
import { propertyOf, typeOf } from "#compiler/symbols.ts";

// What an Effect succeeds with, _A, or fails with, _E.
export function effectPart(checker: Checker, effect: Type, part: "_A" | "_E"): Type | undefined {
	const brand = propertyOf(effect, "~effect/Effect");
	const variance = brand === undefined ? undefined : typeOf(checker, brand).getProperty(part);
	return variance === undefined ? undefined : typeOf(checker, variance).getCallSignatures()[0]?.getReturnType();
}
