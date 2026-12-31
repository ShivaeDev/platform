import type { Cause } from "effect";
import { Effect, Schema } from "effect";
import { Command } from "effect/ui";
import { failureWords } from "#ui/failureWords.ts";
import { SendCommand } from "#ui/SendCommand.ts";
import type { SendServices, SendWay } from "#ui/Sending.ts";
import type { Sent } from "#ui/send.ts";
import { keepWay, wayOf } from "#ui/sendWays.ts";

// The person thought better of it, which is no failure to tell.
export class Dismissed extends Schema.TaggedError<Dismissed>()("Dismissed", { message: Schema.String }) {}

const Args = Schema.Struct({ input: Schema.Unknown, way: Schema.Any });

interface Asked {
	readonly input: unknown;
	readonly way: SendWay;
}

let presses = 0;

// Asks a person for something, such as a photo, and then sends the command made of it: one busy button and one failure, whose Retry sends that
// command again without asking.
export function sendAfter<A, E, E2, R>(name: string, asks: Effect.Effect<Sent<A, E, R>, E2, SendServices>): Sent<A, E | E2, R>;
export function sendAfter(name: string, asks: Effect.Effect<{ readonly args: unknown }, unknown, SendServices>): unknown {
	function made(tells: boolean) {
		const way = keepWay(() => {
			let asked: Asked | undefined;
			presses += 1;
			return {
				chooses: (error, _, gone) =>
					error instanceof Dismissed || (tells && !gone) ? { _tag: "silent" } : asked?.way.chooses(error, asked.input, gone),
				input: presses,
				retries: !tells,
				run: Effect.fnUntraced(function* () {
					if (asked === undefined) {
						const { input, way: token } = yield* Schema.decodeUnknownEffect(Args)((yield* asks).args).pipe(Effect.orDie);
						asked = { input, way: yield* wayOf(token) };
					}
					return yield* asked.way.run(asked.input);
				}),
				says: (value: unknown) => asked?.way.says?.(value, asked.input),
			};
		});
		return SendCommand.make({ command: name, input: null, way });
	}
	return Object.assign(made(false), {
		asked: <M>({ onFailure, onSuccess }: { readonly onFailure: (words: string) => M; readonly onSuccess: (value: unknown) => M }) =>
			made(true).pipe(Command.match({ onFailure: (cause: Cause.Cause<unknown>) => onFailure(failureWords(cause)), onSuccess })),
	});
}
