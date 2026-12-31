import * as Effect from "effect/Effect";
import { quoted } from "#server/differingRows.ts";
import type { AnyEffect } from "#server/hooked.ts";
import { explained } from "#server/wrap.ts";

const HELP =
	"drop the `yield*`. A screen readout such as `value`, `text` or `table` returns its value at once; `yield*` is only for something that returns an Effect.";

function plainValue(error: unknown): unknown {
	if (error instanceof TypeError && /^yield\* .* is not iterable$/u.test(error.message)) {
		error.message = explained(error.message, HELP);
	}
	return error;
}

export function* explainYields<A>(body: Generator<AnyEffect, A, never>, stepBegins: () => void): Generator<AnyEffect, A, never> {
	try {
		stepBegins();
		let step = body.next();
		while (step.done !== true) {
			if (!Effect.isEffect(step.value)) {
				yield* Effect.die(new Error(explained(`The story used \`yield*\` on ${quoted(step.value)}, which is a value and no Effect.`, HELP)));
			}
			const value: never = yield step.value;
			stepBegins();
			step = body.next(value);
		}
		return step.value;
	} catch (error) {
		throw plainValue(error);
	}
}
