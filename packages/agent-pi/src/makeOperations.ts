import { Effect, Exit, Scope, Stream } from "effect";
import { UnknownAcceptance } from "@shivaedev/agent/failures.ts";
import type { Receipt, StartRequest } from "@shivaedev/agent/run.ts";
import { makeRunRegistry } from "@shivaedev/agent/runRegistry.ts";
import { openSession } from "#adapters/openSession.ts";
import { protocolFailure } from "#failure.ts";
import type { PiOptions } from "#PiOptions.ts";
import { PiSdk } from "#PiSdk.ts";
import { textOf } from "#textOf.ts";

export const makeOperations = Effect.fnUntraced(function* (options: PiOptions) {
	const sdk = yield* PiSdk;
	const registry = yield* makeRunRegistry<Effect.Success<ReturnType<typeof openSession>>>("pi", {
		unknownReason: "Pi has no operation-id lookup; missing local evidence does not prove non-acceptance",
	});
	const submit = Effect.fnUntraced(function* (request: StartRequest, resume: string | undefined) {
		const run = yield* openSession(options, request, resume).pipe(Effect.provideService(PiSdk, sdk));
		yield* run.prompt(textOf(request.input), "steer").pipe(
			Effect.tapError((error) =>
				error._tag === "Rejected"
					? registry.record(request.operationId, { evidence: error.message, operationId: request.operationId, type: "not-accepted" })
					: Effect.void,
			),
			Effect.mapError((error) =>
				error._tag === "Rejected" ? error : new UnknownAcceptance({ backend: "pi", message: error.message, operationId: request.operationId }),
			),
		);
		yield* registry.register(request.operationId, run.receipt.reference.value, run);
		yield* registry.record(request.operationId, { receipt: run.receipt, type: "accepted" });
		yield* run.acknowledge;
		return run.receipt;
	});
	const open = Effect.fnUntraced(function* (request: StartRequest, resume: string | undefined) {
		yield* registry.claim(request.operationId);
		const runScope = yield* Scope.fork(yield* Effect.scope);
		return yield* submit(request, resume).pipe(
			Effect.provideService(Scope.Scope, runScope),
			Effect.onError((cause) => Scope.close(runScope, Exit.failCause(cause))),
		);
	});
	return {
		events: (receipt: Receipt) => Stream.unwrap(registry.lookup(receipt).pipe(Effect.map((run) => run.events))),
		inspect: (receipt: Receipt) =>
			registry.lookup(receipt).pipe(
				Effect.flatMap((run) => run.inspect),
				Effect.catchTag("ProtocolFailure", () =>
					Effect.succeed({ reason: "no live execution evidence in this backend scope", type: "missing" as const }),
				),
			),
		lookup: registry.lookup,
		open,
		reconcile: registry.reconcile,
		resume: (reference: { readonly value: string; readonly version: number }, request: StartRequest) =>
			reference.version === 1 ? open(request, reference.value) : Effect.fail(protocolFailure("unsupported session reference version")),
	};
});
