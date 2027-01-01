import { Predicate } from "effect";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import type { FailureChoices } from "#failureChoices.ts";
import type { TagOf } from "#TagOf.ts";
import { own } from "#ui/own.ts";

// Words in place of the message that the error brings.
export type Wording<TError, TInput> = (error: TError, input: TInput) => string;

export type Rejections<E, TInput> = { readonly [TTag in TagOf<E>]?: Wording<Extract<E, { readonly _tag: TTag }>, TInput> };

function worded(wording: unknown) {
	return Predicate.isFunction(wording)
		? (...asked: readonly unknown[]) => ({ message: own(() => String(wording(...asked))) || UNEXPECTED_WORDING })
		: wording;
}

export function failuresOf(rejections: object | undefined): FailureChoices["failures"] {
	return rejections && Object.fromEntries(Object.entries(rejections).map(([tag, wording]) => [tag, worded(wording)]));
}
