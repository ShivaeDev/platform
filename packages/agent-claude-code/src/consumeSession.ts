import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { Cause, Effect, Queue, Stream } from "effect";
import { BackendUnavailable } from "@shivaedev/agent/failures.ts";
import type { InputQueue } from "#adapters/InputQueue.ts";
import { repairSession } from "#adapters/repairSession.ts";
import type { Delivery } from "#sessionLanes.ts";

function unavailable(error: unknown) {
	return new BackendUnavailable({ backend: "claude-code", message: String(error) });
}

export interface SessionState {
	nativeRef: string | undefined;
	stopped: boolean;
}

interface Consumer {
	readonly deliver: (delivery: Delivery) => void;
	readonly deliveries: Queue.Queue<Delivery, BackendUnavailable | Cause.Done>;
	readonly input: InputQueue;
	readonly live: AsyncIterable<SDKMessage>;
	readonly state: SessionState;
}

// After the provider stream ends, subagent transcripts are read back so the repair lane can fill gaps the stream left.
function repairAfterStream({ deliver, state }: Consumer, cwd: string) {
	return Effect.suspend(() =>
		state.stopped || state.nativeRef === undefined
			? Effect.void
			: Effect.map(repairSession(state.nativeRef, cwd), (repair) => {
					if (!state.stopped) {
						deliver({ kind: "repair", repair });
					}
				}),
	);
}

export function consumeSession(consumer: Consumer, cwd: string) {
	const { deliver, deliveries, input, live, state } = consumer;
	return Stream.fromAsyncIterable(live, unavailable).pipe(
		Stream.takeWhile(() => !state.stopped),
		Stream.runForEach((message) => Effect.sync(() => deliver({ kind: "frame", message }))),
		Effect.andThen(repairAfterStream(consumer, cwd)),
		Effect.catch((error) =>
			Effect.sync(() => {
				if (!state.stopped) {
					Queue.failCauseUnsafe(deliveries, Cause.fail(error));
				}
			}),
		),
		Effect.ensuring(
			Effect.sync(() => {
				input.close();
				Queue.endUnsafe(deliveries);
			}),
		),
	);
}
