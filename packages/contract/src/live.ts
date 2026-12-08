import { Cause, Effect, Option, Queue, Schema, type Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Key } from "@shivaedev/changes/keys.ts";
import { COMMAND_REFLECTED } from "#commandReflected.ts";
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
	readonly retrying: boolean;
}
export interface LiveOptions<E, R> {
	readonly resume?: Atom.Atom<unknown>;
	readonly retryDelay?: import("effect").Duration.Input;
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

export function live<R, E, TRuntimeError>(runtime: Atom.AtomRuntime<R, TRuntimeError>, options: LiveOptions<E, R>) {
	const paused = Atom.make(false);
	const status = Atom.make<LiveStatus<E>>({
		connection: "connecting",
		failure: Option.none(),
		needsResync: true,
		pending: 0,
		rereading: false,
		retrying: false,
	});
	const connection = runtime
		.atom((get) =>
			Effect.gen(function* () {
				get.mount(status);
				get.mount(paused);
				const resumed = yield* Queue.unbounded<void>();
				yield* retryOnChange(status, [COMMAND_REFLECTED], () => get.refreshSelf());
				function update(value: Partial<LiveStatus<E>>) {
					get.set(status, { ...get.once(status), ...value });
				}
				// A refresh or retry restarts a subscription that settled as failed or is between retries, so it is connecting again and the
				// failure it shows is being read again.
				if (get.once(status).connection !== "live") {
					update({ connection: "connecting", failure: Option.none(), needsResync: true, pending: 0, rereading: false, retrying: false });
				}
				get.addFinalizer(() => {
					if (get.registry.getNodes().has(status)) {
						update({ connection: "connecting", failure: Option.none(), needsResync: true, pending: 0, rereading: false, retrying: false });
					}
				});
				function resyncsOnResume() {
					const current = get.once(status);
					if (get.once(paused) || (current.connection === "failed" && !Option.exists(current.failure, (failure) => retriesLive(failure)))) {
						return false;
					}
					update({ needsResync: true, rereading: Option.isSome(current.failure) });
					return true;
				}
				if (options.resume !== undefined) {
					get.once(options.resume);
					yield* wakeOnChange(get, options.resume, resyncsOnResume, resumed);
				}
				const attempt = liveAttempt(options.stream, {
					delivered: () => update({ connection: "live", failure: Option.none(), needsResync: false, pending: 0, rereading: false, retrying: false }),
					denied: (denial) =>
						update({
							connection: "failed",
							failure: Option.some(Cause.fail(denial)),
							needsResync: true,
							pending: 0,
							rereading: false,
							retrying: false,
						}),
					paused: () => get.once(paused),
					queued: () =>
						update({
							connection: "live",
							needsResync: true,
							pending: Math.min(256, get.once(status).pending + 1),
							rereading: false,
							retrying: false,
						}),
				});
				const reread = Effect.suspend(() => {
					const current = get.once(status);
					if (Option.isSome(current.failure) && !current.rereading) {
						update({ retrying: true });
					}
					return attempt;
				});
				yield* liveRetry(
					reread,
					(failure, retry) =>
						update({
							connection: shownAsFailed(failure, retry) ? "failed" : "reconnecting",
							failure,
							needsResync: true,
							rereading: false,
							retrying: false,
						}),
					{ delay: options.retryDelay, resume: resumed },
				);
			}),
		)
		.pipe(Atom.setIdleTTL(0));
	connections.add(connection);
	return { connection, paused, status };
}
