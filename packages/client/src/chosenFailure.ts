import { Predicate } from "effect";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";
import type { FailureChoices } from "#failureChoices.ts";

export type ChosenFailure =
	{ readonly _tag: "message"; readonly message: string } | { readonly _tag: "outcome"; readonly outcome: unknown } | { readonly _tag: "silent" };

const silent = { _tag: "silent" } as const;

// What the code that sent a command chose for this failure, or nothing where it left that to platform.
export function chosenFailure(error: unknown, input: unknown, choices: FailureChoices): ChosenFailure | undefined {
	if (choices.silent === true) {
		return silent;
	}
	const tag = Predicate.hasProperty(error, "_tag") && Predicate.isString(error._tag) ? error._tag : undefined;
	const choice = tag === undefined ? undefined : choices.failures?.[tag];
	if (choice === "silent") {
		return silent;
	}
	if (choice === "message") {
		const message = wordsOf(error);
		// An error without words of its own gets platform's, or a notice would stand there empty.
		return message === "" ? undefined : { _tag: "message", message };
	}
	return Predicate.isFunction(choice) ? { _tag: "outcome", outcome: choice(error, input) } : undefined;
}
