import { Clock, type DateTime, Effect, Option, Queue, Stream } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { type Key, readKeys } from "@shivaedev/changes/keys.ts";
import type { initialize } from "#live-server/initialize.ts";

export interface LiveHint {
	readonly reason: "resync" | "changed" | "confirmed";
	readonly synced: readonly number[];
}

export const openLiveHints = Effect.fnUntraced(function* (
	{ resyncKey, syncClients }: Effect.Success<typeof initialize>,
	keys: readonly Key[],
	syncClient?: string,
) {
	const reactivity = yield* Reactivity.Reactivity;
	const waiting = yield* Queue.sliding<void>(1);
	let reason: LiveHint["reason"] = "resync";
	let synced = new Set<number>();
	let turning = Number.POSITIVE_INFINITY;
	const listening = new Map<string, () => void>();
	function wake() {
		Queue.offerUnsafe(waiting, undefined);
	}
	function changed() {
		reason = reason === "resync" ? reason : "changed";
		wake();
	}
	function listen(added: readonly Key[]) {
		for (const key of added) {
			const names = readKeys([key]);
			const [own = ""] = names;
			if (!listening.has(own)) {
				// Reactivity knows a listener by its function, and two keys of one collection share a name.
				listening.set(
					own,
					reactivity.registerUnsafe(names, () => changed()),
				);
			}
		}
	}
	function listenOnly(current: readonly Key[]) {
		listen(current);
		const kept = new Set(current.map((key) => readKeys([key])[0]));
		for (const [own, stop] of listening) {
			if (!kept.has(own)) {
				stop();
				listening.delete(own);
			}
		}
	}
	function turnsAt(moment: DateTime.Utc) {
		turning = Math.min(turning, moment.epochMilliseconds);
	}
	// The number joins the change that already waits, so it stays behind every rerun that change causes.
	function sync(id: number) {
		synced.add(id);
		wake();
	}
	listen(keys);
	const stopResync = reactivity.registerUnsafe([resyncKey], () => {
		reason = "resync";
		wake();
	});
	if (syncClient !== undefined) {
		syncClients.set(syncClient, (syncClients.get(syncClient) ?? new Set()).add(sync));
	}
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			listenOnly([]);
			stopResync();
			if (syncClient !== undefined) {
				const subscriptions = syncClients.get(syncClient);
				subscriptions?.delete(sync);
				if (subscriptions?.size === 0) {
					syncClients.delete(syncClient);
				}
			}
		}),
	);
	wake();
	const news = Effect.gen(function* () {
		const left = turning - (yield* Clock.currentTimeMillis);
		if (left === Number.POSITIVE_INFINITY) {
			return yield* Queue.take(waiting);
		}
		if (Option.isNone(yield* Effect.timeoutOption(Queue.take(waiting), Math.max(left, 0)))) {
			reason = reason === "resync" ? reason : "changed";
		}
	});
	const next = Effect.map(news, (): LiveHint => {
		if (reason !== "confirmed") {
			turning = Number.POSITIVE_INFINITY;
		}
		const hint = { reason, synced: [...synced] };
		reason = "confirmed";
		synced = new Set();
		return hint;
	});
	return { listen, listenOnly, stream: Stream.fromEffectRepeat(next), turnsAt };
});

export type OpenedHints = Effect.Success<ReturnType<typeof openLiveHints>>;
