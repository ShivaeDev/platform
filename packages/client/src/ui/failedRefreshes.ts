import { type Cause, Effect, Layer, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { mayNotRead } from "@shivaedev/contract/retainQuery.ts";
import { afterRead } from "#adapters/afterRead.ts";
import { withServices } from "#adapters/withServices.ts";
import type { FailureChoices } from "#failureChoices.ts";
import { lookOfReads } from "#ui/look.ts";
import { Notices } from "#ui/Notices.ts";
import { isWaitingForConnection, type ReadFailure, readFailure } from "#ui/readFailure.ts";
import { watchLeaving } from "#ui/watchLeaving.ts";

type Query = Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;

export interface RefreshWatch {
	readonly heard: (query: Query, cause: Cause.Cause<unknown> | undefined, failures: FailureChoices["failures"]) => void;
}

export const refreshWatch = Atom.keepAlive(Atom.make<RefreshWatch | undefined>(undefined));

const watch = Effect.gen(function* () {
	const registry = yield* AtomRegistry.AtomRegistry;
	const notices = yield* Notices;
	const served = yield* withServices<never>();
	const failed = new Map<Query, ReadFailure>();
	const told = new Set<string>();

	function queriesOf(message: string) {
		return [...failed].filter(([, each]) => each.message === message).map(([query]) => query);
	}
	const readAgain = Effect.fnUntraced(function* (message: string) {
		yield* Effect.forEach(
			queriesOf(message),
			(query) => {
				registry.refresh(query);
				return Effect.exit(AtomRegistry.getResult(registry, query, { suspendOnWaiting: true }));
			},
			{ concurrency: "unbounded", discard: true },
		);
		if (queriesOf(message).length > 0) {
			yield* tell(message);
		}
	});
	function tell(message: string): Effect.Effect<void> {
		const failures = queriesOf(message).flatMap((query) => failed.get(query) ?? []);
		const retry = failures.some(({ retries }) => retries) ? { label: "Retry", run: readAgain(message) } : undefined;
		return notices.post({
			button: failures.some(({ outdated }) => outdated) ? "newerPage" : retry,
			id: `read: ${message}`,
			kind: "failure",
			message,
		});
	}
	// An outage fails every query of a page at once, so those that say the same share one notice, which goes with the last of them.
	const settle: Effect.Effect<void> = Effect.suspend(() => {
		const heardNow = [...failed.values()].filter(({ gone, message }) => !(gone && isLeaving()) || told.has(message));
		const messages = new Set(heardNow.map(({ message }) => message));
		const ended = told.difference(messages);
		const fresh = messages.difference(told);
		for (const message of ended) {
			told.delete(message);
		}
		for (const message of fresh) {
			told.add(message);
		}
		return Effect.andThen(
			Effect.forEach(ended, (message) => notices.close(`read: ${message}`), { discard: true }),
			Effect.forEach(fresh, tell, { discard: true }),
		);
	});
	const isLeaving = yield* watchLeaving(settle);
	const heard: RefreshWatch["heard"] = (query, cause, failures) => {
		if (cause === undefined) {
			failed.delete(query);
		} else {
			failed.set(query, readFailure(cause, { failures }, registry.get(lookOfReads).words));
		}
		afterRead(served(settle));
	};
	registry.set(refreshWatch, { heard });
});

export const failedRefreshes: Layer.Layer<never, never, AtomRegistry.AtomRegistry | Notices> = Layer.effectDiscard(watch);

interface Telling {
	// The query of the contract, where what is read is made of it: only the contract knows which failure means that this person may not read it.
	readonly asked?: Atom.Atom<unknown>;
	readonly failures?: FailureChoices["failures"];
	readonly showsOther?: boolean;
}

export function tellingRefreshes<A, E>(
	query: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	{ asked = query, failures, showsOther = false }: Telling = {},
): Atom.Atom<AsyncResult.AsyncResult<A, E>> {
	const told: typeof query = Atom.transform(query, (get): AsyncResult.AsyncResult<A, E> => {
		const result = get(query);
		const now = get(refreshWatch);
		if (now === undefined) {
			return result;
		}
		const keeps = AsyncResult.isFailure(result) && (Option.isSome(result.previousSuccess) || (showsOther && !mayNotRead(asked, result.cause)));
		const stale = keeps && !isWaitingForConnection(result.cause);
		now.heard(told, stale ? result.cause : undefined, failures);
		get.addFinalizer(() => now.heard(told, undefined, failures));
		return result;
	}).pipe(Atom.setIdleTTL(0));
	return told;
}
