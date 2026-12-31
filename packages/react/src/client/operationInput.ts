import { Effect } from "effect";
import type { AtomServices } from "@shivaedev/client/AtomServices.ts";
import type { LooseOperation } from "@shivaedev/client/boundOperation.ts";
import type { Decoded, FieldFailure, Fields } from "@shivaedev/form/shape.ts";
import type { FixedOption } from "#client/operationForm.ts";

type Made<TInput, R> = TInput | Effect.Effect<TInput, FieldFailure, AtomServices<R>>;

// An `input` makes the whole payload, so nothing is left that `fixed` would have to supply.
export type InputOption<TFields extends Fields, TFixed, TInput, R, TRequired> =
	| ({
			// Runs once per press, with `fixed` and the form's values, and returns what the operation receives.
			readonly input: (values: Decoded<TFields> & TFixed) => Made<TInput, R>;
	  } & FixedOption<TInput, TFixed, never>)
	| ({ readonly input?: undefined } & FixedOption<TInput, TFixed, TRequired>);

export interface LooseInput {
	readonly fixed?: object | undefined;
	readonly input?: ((values: Decoded<Fields>) => Made<object, unknown>) | undefined;
}

function isEffect(made: Made<object, unknown>): made is Effect.Effect<object, FieldFailure, AtomServices<unknown>> {
	return Effect.isEffect(made);
}

export function operationInput(operation: LooseOperation, { fixed, input }: LooseInput) {
	return (values: Decoded<Fields>) => {
		const whole = { ...fixed, ...values };
		if (input === undefined) {
			return operation.run(whole);
		}
		const made = input(whole);
		return isEffect(made) ? Effect.flatMap(made, (payload) => operation.run(payload)) : operation.run(made);
	};
}
