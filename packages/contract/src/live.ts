import { Cause, Effect, Option, Queue, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { COMMAND_REFLECTED } from "#commandReflected.ts";
import { readHeld, updateHeld } from "#heldAtoms.ts";
import { liveRetry, retriesLive, shownAsFailed } from "#liveRetry.ts";
import type { SubscriptionEvent } from "#queryUpdate.ts";
import type { QueryReadDenied } from "#readPolicyErrors.ts";
import { retryOnChange } from "#retryOnChange.ts";

export interface LiveStatus<E> {
	readonly connection: "connecting" | "live" | "reconnecting" | "failed";
	readonly failure: Option.Option<Cause.Cause<E | QueryReadDenied>>;
	readonly rereading: boolean;
	readonly resuming: boolean;
}
export interface LiveOptions<E, R> {
	readonly renewed: Effect.Effect<void, E, R>;
	readonly reopened: Effect.Effect<void, E, R>;
	readonly resume: Atom.Atom<unknown>;
	readonly stream: Stream.Stream<SubscriptionEvent, E, R>;
}

// The registry calls its subscribers synchronously, so subscribing is a side effect.
function wakeOnChange(get: Atom.AtomContext, atom: Atom.Atom<unknown>, wakes: () => boolean, woken: Queue.Queue<void>) {
	return Effect.sync(() =>
		get.subscribe(atom, () => {
			if (wakes()) {
				Queue.offerUnsafe(woken, undefined);
			}
		}),
	);
}

function settled<E>(connection: LiveStatus<E>["connection"], failure: LiveStatus<E>["failure"] = Option.none()): LiveStatus<E> {
	return { connection, failure, rereading: false, resuming: false };
}

export function live<R, E, TRuntimeError>(runtime: Atom.AtomRuntime<R, TRuntimeError>, options: LiveOptions<E, R>) {
	const status = Atom.make(settled<E>("connecting"));
	const connection = runtime
		.atom((get) =>
			Effect.gen(function* () {
				get.mount(status);
				const resumed = yield* Queue.unbounded<void>();
				yield* retryOnChange(status, [COMMAND_REFLECTED], () => get.refreshSelf());
				function update(value: Partial<LiveStatus<E>>) {
					updateHeld(get, status, (current) => ({ ...current, ...value }));
				}
				// A refresh or retry restarts a subscription that settled as failed or is between retries, so it is connecting again and the
				// failure it shows is being read again.
				if (get.once(status).connection !== "live") {
					update(settled("connecting"));
				}
				get.addFinalizer(() => update(settled("connecting")));
				function resyncsOnResume() {
					const current = get.once(status);
					if (current.connection === "failed" && !Option.exists(current.failure, (failure) => retriesLive(failure))) {
						return false;
					}
					update({ rereading: Option.isSome(current.failure), resuming: true });
					return true;
				}
				get.once(options.resume);
				yield* wakeOnChange(get, options.resume, resyncsOnResume, resumed);
				const attempt = options.stream.pipe(
					Stream.runForEach((event) =>
						Effect.sync(() => update(event._tag === "QueryReadDenied" ? settled("failed", Option.some(Cause.fail(event))) : settled("live"))),
					),
					Effect.scoped,
				);
				const reread = Effect.suspend(() => {
					if (Option.isSome(get.once(status).failure)) {
						update({ rereading: true });
					}
					return attempt;
				});
				yield* liveRetry({
					attempt: reread,
					ended: (failure, retry) => update(settled(shownAsFailed(failure, retry) ? "failed" : "reconnecting", failure)),
					renewed: options.renewed,
					reopened: options.reopened,
					resume: resumed,
					wasLive: () => Option.exists(readHeld(get, status), (current) => current.connection === "live"),
				});
			}),
		)
		.pipe(Atom.setIdleTTL(0));
	return { connection, status };
}
