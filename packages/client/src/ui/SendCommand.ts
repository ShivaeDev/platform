import { Cause, Effect, Fiber, Hash, Schema, Scope } from "effect";
import { Command } from "effect/ui";
import { reportBrowserError } from "#adapters/browserErrors.ts";
import { failureWords } from "#ui/failureWords.ts";
import { Notices } from "#ui/Notices.ts";
import type { Notice, Sending, SendServices } from "#ui/Sending.ts";
import { wayOf } from "#ui/sendWays.ts";
import { toldFailure, type UnexpectedWords } from "#ui/toldFailure.ts";

export type Serve = <A, E>(effect: Effect.Effect<A, E, SendServices>) => Effect.Effect<A, E>;

interface Sender {
	gone: boolean;
}

interface Failed {
	readonly command: string;
	readonly unsentInput: number | undefined;
}

// One that was never sent stays until its own input went through, or a drink that was not saved would look saved as soon as the next one is.
function settles({ command, input }: Sending, failed: Failed) {
	return failed.command === command && (failed.unsentInput === undefined || failed.unsentInput === Hash.hash(input));
}

const makeSend = Effect.fnUntraced(function* (words: UnexpectedWords, served: Serve) {
	const notices = yield* Notices;
	const failures = new Map<string, Failed>();
	let actions = 0;

	function close(id: string) {
		failures.delete(id);
		return notices.close(id);
	}
	function says({ command }: Sending, { action, message }: Notice) {
		if (action === undefined) {
			return notices.post({ id: `${command}: ${message}`, kind: "success", message });
		}
		actions += 1;
		const id = `${command} #${actions}`;
		const { done, label } = action;
		const run = Effect.matchCauseEffect(served(action.run), {
			onFailure: (cause) => notices.answer(id, failureWords(cause)),
			onSuccess: () => (done === undefined ? notices.close(id) : notices.answer(id, done)),
		});
		return notices.post({ button: { label, run }, id, kind: "success", message });
	}
	const fails = Effect.fnUntraced(function* (sending: Sending, sender: Sender, cause: Cause.Cause<unknown>) {
		if (Cause.hasInterruptsOnly(cause)) {
			return;
		}
		if (Cause.hasDies(cause)) {
			reportBrowserError("error", Cause.squash(cause));
		}
		const told = toldFailure(cause, sending, sender.gone, words);
		if (told === undefined) {
			return;
		}
		const { id, message, outdated, unsent } = told;
		failures.set(id, { command: sending.command, unsentInput: unsent ? Hash.hash(sending.input) : undefined });
		const retry = unsent ? { label: "Retry", run: Effect.asVoid(Effect.exit(send(sending, sender))) } : undefined;
		yield* notices.post({ button: outdated ? "newerPage" : retry, id, kind: "failure", message });
	});
	function send(sending: Sending, sender: Sender): Effect.Effect<unknown, Cause.Cause<unknown>> {
		return Effect.suspend(() => {
			const settled = [...failures].filter(([, failed]) => settles(sending, failed)).map(([id]) => id);
			return served(sending.run(sending.input)).pipe(
				Effect.sandbox,
				Effect.tapError((cause) => fails(sending, sender, cause)),
				Effect.tap(() => Effect.forEach(settled, close, { discard: true })),
				Effect.tap((value) => {
					const notice = sending.says?.(value, sending.input);
					return notice === undefined ? Effect.void : says(sending, notice);
				}),
			);
		});
	}
	return send;
});

// Sends every command of a contract. The request belongs to the person and not to the component, so leaving the page neither stops it nor
// hides how it ended.
export class SendCommand extends Command.Service<SendCommand>()("SendCommand", {
	args: { command: Schema.String, input: Schema.Unknown, way: Schema.Any },
	error: Schema.Any,
	success: Schema.Any,
}) {
	static readonly for = <R>(words: UnexpectedWords, serve: Effect.Effect<Serve, never, R>) =>
		this.toLayer(
			Effect.gen(function* () {
				const scope = yield* Scope.Scope;
				const send = yield* makeSend(words, yield* serve);
				return Effect.fnUntraced(function* ({ command, input, way }) {
					const sending = { ...(yield* wayOf(way)), command, input };
					const component: Sender = { gone: false };
					const left = Effect.sync(() => {
						component.gone = true;
					});
					const sent = yield* Effect.forkIn(send(sending, component), scope);
					return yield* Effect.onInterrupt(Fiber.join(sent), () => left);
				});
			}),
		);
}
