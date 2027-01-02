import { Effect, Fiber, Schema, Scope } from "effect";
import { Command } from "effect/ui";
import { GoTo } from "#ui/GoTo.ts";
import { makeSend } from "#ui/makeSend.ts";
import type { LeadsTo, Sending } from "#ui/Sending.ts";
import type { Serve } from "#ui/Serve.ts";
import { wayOf } from "#ui/sendWays.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";
import type { Sender } from "#ui/unsent.ts";

const args = { command: Schema.String, input: Schema.Unknown, way: Schema.Any };
const isSent = Schema.is(Schema.Struct({ args: Schema.Struct(args) }));

// Sends every command of a contract. The request belongs to the person and not to the component, so leaving the page neither stops it nor
// hides how it ended.
export class SendCommand extends Command.Service<SendCommand>()("SendCommand", {
	args,
	error: Schema.Any,
	success: Schema.Any,
}) {
	static readonly for = <R>(words: UnexpectedWords, serve: Effect.Effect<Serve, never, R>) =>
		this.toLayer(
			Effect.gen(function* () {
				const scope = yield* Scope.Scope;
				const send = yield* makeSend(words, yield* serve);
				const goTo = yield* GoTo;
				// Somebody turned a switch off again and left before the server had heard that it was on.
				const sendsNext = Effect.fnUntraced(function* ({ around, control }: Sending, sender: Sender) {
					const next = control?.of?.next;
					if (sender.gone && isSent(next)) {
						yield* Effect.ignoreCause(send({ ...(yield* wayOf(next.args.way)), ...next.args, around, control: undefined }, { sender }));
					}
				});
				return Effect.fnUntraced(function* ({ command, input, way }) {
					const { succeeds, ...how } = yield* wayOf(way);
					const around = yield* Effect.context();
					let next: LeadsTo | undefined;
					const sending = {
						command,
						input,
						...how,
						around,
						succeeds: (value: unknown) => {
							next = succeeds?.(value);
							return next;
						},
					};
					const component: Sender = { gone: false };
					const left = Effect.suspend(() => {
						component.gone = true;
						return component.unheard ?? Effect.void;
					});
					const lasts = send(sending, { sender: component }).pipe(
						Effect.tap(() => (next === undefined ? Effect.void : goTo(next))),
						Effect.ensuring(Effect.suspend(() => sendsNext(sending, component))),
					);
					const sent = yield* Effect.forkIn(lasts, scope);
					return yield* Effect.onInterrupt(Fiber.join(sent), () => left);
				});
			}),
		);
}
