import { Cause, Effect, Option, Queue, Schema, type Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Key } from "@shivaedev/changes/keys.ts";
import { COMMAND_REFLECTED } from "#commandReflected.ts";
import { readHeld, updateHeld } from "#heldAtoms.ts";
import { liveAttempt } from "#liveAttempt.ts";
import { liveRetry, retriesLive, shownAsFailed } from "#liveRetry.ts";
import type { SubscriptionEvent } from "#queryUpdate.ts";
import type { QueryReadDenied } from "#readPolicyErrors.ts";
import { retryOnChange } from "#retryOnChange.ts";

export const LiveHint = Schema.Union([
	Schema.Struct({ _tag: Schema.Literal("Changed"), keys: Schema.Array(Key) }),
	Schema.Struct({ _tag: Schema.Literal("Resync") }),
]);
export type LiveHint = typeof LiveHint.Type;
export interface LiveStatus<E> {
	readonly connection: "connecting" | "live" | "reconnecting" | "failed";
	readonly failure: Option.Option<Cause.Cause<E | QueryReadDenied>>;
	readonly needsResync: boolean;
	readonly pending: number;
	readonly rereading: boolean;
	readonly resuming: boolean;
}
export interface LiveOptions<E, R> {
	readonly reopened: Effect.Effect<void, E, R>;
	readonly resume: Atom.Atom<unknown>;
	readonly stream: Stream.Stream<SubscriptionEvent, E, R>;
}

const connections = new WeakSet<Atom.Atom<unknown>>();

export function isLiveConnection(atom: Atom.Atom<unknown>): boolean {
	return connections.has(atom);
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

const CONNECTING = {
	connection: "connecting",
	failure: Option.none(),
	needsResync: true,
	pending: 0,
	rereading: false,
	resuming: false,
} as const;

function queuedOne<E>(current: LiveStatus<E>): LiveStatus<E> {
	return { ...current, connection: "live", needsResync: true, pending: current.pending + 1, rereading: false, resuming: false };
}

export function live<R, E, TRuntimeError>(runtime: Atom.AtomRuntime<R, TRuntimeError>, options: LiveOptions<E, R>) {
	const paused = Atom.make(false);
	const status = Atom.make<LiveStatus<E>>(CONNECTING);
	const connection = runtime
		.atom((get) =>
			Effect.gen(function* () {
				get.mount(status);
				get.mount(paused);
				const resumed = yield* Queue.unbounded<void>();
				yield* retryOnChange(status, [COMMAND_REFLECTED], () => get.refreshSelf());
				function update(value: Partial<LiveStatus<E>>) {
					updateHeld(get, status, (current) => ({ ...current, ...value }));
				}
				// A refresh or retry restarts a subscription that settled as failed or is between retries, so it is connecting again and the
				// failure it shows is being read again.
				if (get.once(status).connection !== "live") {
					update(CONNECTING);
				}
				get.addFinalizer(() => update(CONNECTING));
				function resyncsOnResume() {
					const current = get.once(status);
					if (get.once(paused) || (current.connection === "failed" && !Option.exists(current.failure, (failure) => retriesLive(failure)))) {
						return false;
					}
					update({ needsResync: true, rereading: Option.isSome(current.failure), resuming: true });
					return true;
				}
				get.once(options.resume);
				yield* wakeOnChange(get, options.resume, resyncsOnResume, resumed);
				const attempt = liveAttempt(options.stream, {
					delivered: () => update({ connection: "live", failure: Option.none(), needsResync: false, pending: 0, rereading: false, resuming: false }),
					denied: (denial) =>
						update({
							connection: "failed",
							failure: Option.some(Cause.fail(denial)),
							needsResync: true,
							pending: 0,
							rereading: false,
							resuming: false,
						}),
					paused: () => get.once(paused),
					queued: () => updateHeld(get, status, queuedOne),
				});
				const reread = Effect.suspend(() => {
					if (Option.isSome(get.once(status).failure)) {
						update({ rereading: true });
					}
					return attempt;
				});
				yield* liveRetry({
					attempt: reread,
					ended: (failure, retry) =>
						update({
							connection: shownAsFailed(failure, retry) ? "failed" : "reconnecting",
							failure,
							needsResync: true,
							rereading: false,
							resuming: false,
						}),
					reopened: options.reopened,
					resume: resumed,
					wasLive: () => Option.exists(readHeld(get, status), (current) => current.connection === "live"),
				});
			}),
		)
		.pipe(Atom.setIdleTTL(0));
	connections.add(connection);
	return { connection, paused, status };
}
