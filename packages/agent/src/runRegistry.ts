import { Effect, type Scope } from "effect";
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

export const makeRunRegistry = Effect.fnUntraced(function* <TRun>(
	backend: string,
	options: { readonly unknownReason: string },
): Effect.fn.Return<RunRegistry<TRun>> {
	const failures = failuresFor(backend);
	const claimed = new Set<string>();
	const evidence = new Map<string, Reconciliation>();
	const live = new Map<string, { readonly reference: string; readonly run: TRun }>();
	return yield* Effect.succeed<RunRegistry<TRun>>({
		claim: (operationId) =>
			Effect.suspend(() => {
				if (claimed.has(operationId)) {
					return Effect.fail(failures.protocol("operation already attempted; reconcile instead"));
				}
				claimed.add(operationId);
				return Effect.void;
			}),
		lookup: (receipt) =>
			Effect.suspend(() => {
				const entry = live.get(receipt.operationId);
				return receipt.backend === backend && receipt.reference.version === 1 && entry?.reference === receipt.reference.value
					? Effect.succeed(entry.run)
					: Effect.fail(failures.protocol("run is not open in this backend scope"));
			}),
		reconcile: (operationId) =>
			Effect.sync((): Reconciliation => evidence.get(operationId) ?? { operationId, reason: options.unknownReason, type: "uncertain" }),
		record: (operationId, value) => Effect.sync(() => void evidence.set(operationId, value)),
		register: (operationId, reference, run) =>
			Effect.acquireRelease(
				Effect.sync(() => void live.set(operationId, { reference, run })),
				() => Effect.sync(() => void live.delete(operationId)),
			),
	});
});
