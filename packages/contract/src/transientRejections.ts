import { Predicate } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { querySignals } from "#querySignals.ts";

const declared = new WeakMap<object, readonly string[]>();

// Every wrapper of a bound query shares its signals, so the tags its declaration names reach whichever atom a screen holds.
export function declareTransient(query: Atom.Atom<unknown>, tags: readonly string[]): void {
	declared.set(querySignals(query), tags);
}

export function transientRejections(query: Atom.Atom<unknown>): readonly string[] {
	return declared.get(querySignals(query)) ?? [];
}

export function readsAgain(error: unknown, transient: readonly string[]): boolean {
	return isTransientFailure(error) || (Predicate.hasProperty(error, "_tag") && Predicate.isString(error._tag) && transient.includes(error._tag));
}
