import { Cache, type Duration, Effect, Option, type Scope, Semaphore } from "effect";
import { failuresFor, type ProtocolFailure } from "#failures.ts";
import type { Receipt, Reconciliation } from "#run.ts";

// register only makes a run reachable; acceptance is recorded where the provider acknowledges, which can come before or after registration.
export interface RunRegistry<TRun> {
	readonly claim: (operationId: string) => Effect.Effect<void, ProtocolFailure>;
	readonly lookup: (receipt: Receipt) => Effect.Effect<TRun, ProtocolFailure>;
	readonly reconcile: (operationId: string) => Effect.Effect<Reconciliation>;
	readonly record: (operationId: string, evidence: Reconciliation) => Effect.Effect<void>;
	readonly register: (operationId: string, reference: string, run: TRun) => Effect.Effect<void, never, Scope.Scope>;
}

export interface RunRetention {
	readonly capacity?: number | undefined;
	readonly timeToLive?: Duration.Input | undefined;
}

// A caller needs an attempt's claim and evidence only until it reconciles a lost acknowledgement, so both expire together, generously.
export const makeRunRegistry = Effect.fnUntraced(function* <TRun>(
	backend: string,
	options: { readonly unknownReason: string } & RunRetention,
): Effect.fn.Return<RunRegistry<TRun>> {
	const failures = failuresFor(backend);
	const attempts = yield* Cache.make<string, Option.Option<Reconciliation>>({
		capacity: options.capacity ?? 10_000,
		lookup: () => Effect.succeedNone,
		timeToLive: options.timeToLive ?? "24 hours",
	});
	const claiming = yield* Semaphore.make(1);
	const live = new Map<string, { readonly reference: string; readonly run: TRun }>();
	return yield* Effect.succeed<RunRegistry<TRun>>({
		claim: (operationId) =>
			Effect.gen(function* () {
				if (live.has(operationId) || (yield* Cache.has(attempts, operationId))) {
					return yield* failures.protocol("operation already attempted; reconcile instead");
				}
				yield* Cache.get(attempts, operationId);
			}).pipe(claiming.withPermits(1)),
		lookup: (receipt) =>
			Effect.suspend(() => {
				const entry = live.get(receipt.operationId);
				return receipt.backend === backend && receipt.reference.version === 1 && entry?.reference === receipt.reference.value
					? Effect.succeed(entry.run)
					: Effect.fail(failures.protocol("run is not open in this backend scope"));
			}),
		reconcile: (operationId) =>
			Cache.getOption(attempts, operationId).pipe(
				Effect.map(
					(attempt): Reconciliation =>
						Option.getOrElse(Option.flatten(attempt), () => ({ operationId, reason: options.unknownReason, type: "uncertain" as const })),
				),
			),
		record: (operationId, value) => Cache.set(attempts, operationId, Option.some(value)),
		register: (operationId, reference, run) =>
			Effect.acquireRelease(
				Effect.sync(() => void live.set(operationId, { reference, run })),
				() => Effect.sync(() => void live.delete(operationId)),
			),
	});
});
