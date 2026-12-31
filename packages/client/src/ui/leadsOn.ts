import { Effect, Schema } from "effect";
import { Dismissed } from "#ui/Dismissed.ts";
import type { SendWay } from "#ui/Sending.ts";
import { wayOf } from "#ui/sendWays.ts";

const isDismissed = Schema.is(Dismissed);
const isSent = Schema.is(Schema.Struct({ sends: Schema.Struct({ input: Schema.Unknown, way: Schema.ObjectKeyword }) }));

// A function that asks for something and answers with the command made of it. From then on it is that command which fails, says and is retried.
export function leadsOn<TInput, A>(first: SendWay<TInput, A>): SendWay<TInput, A> {
	let next: { readonly input: unknown; readonly way: SendWay } | undefined;
	return {
		...first,
		chooses: (error, input, gone) => {
			if (isDismissed(error)) {
				return { _tag: "silent" };
			}
			return next === undefined ? first.chooses(error, input, gone) : next.way.chooses(error, next.input, gone);
		},
		leadsTo: () => next,
		run: Effect.fnUntraced(function* (input: TInput) {
			if (next === undefined) {
				const answer = yield* first.run(input);
				if (!isSent(answer)) {
					return answer;
				}
				next = { input: answer.sends.input, way: yield* wayOf(answer.sends.way) };
			}
			return yield* next.way.run(next.input);
		}),
		says: (value, input) => first.says?.(value, input) ?? next?.way.says?.(value, next.input),
	};
}
