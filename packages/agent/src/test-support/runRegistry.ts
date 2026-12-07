import { Effect, Exit, Scope } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { Receipt } from "#run.ts";
import { makeRunRegistry } from "#runRegistry.ts";

const UNKNOWN = "the scripted backend has no operation-id lookup";

function receiptOf(operationId: string, reference = `run:${operationId}`, backend = "scripted"): Receipt {
	return { backend, operationId, reference: { value: reference, version: 1 } };
}

export const runRegistry = storyKit({
	create: () =>
		Effect.gen(function* () {
			const registry = yield* makeRunRegistry<string>("scripted", { unknownReason: UNKNOWN });
			const scopes = new Map<string, Scope.Closeable>();
			yield* Effect.addFinalizer(() => Effect.forEach(scopes.values(), (scope) => Scope.close(scope, Exit.void)));
			return { registry, scopes };
		}),
	name: "run registry",
	stages: ["backend"],
	verbs: ({ registry, scopes }, story) => ({
		acknowledge: (operationId: string) => {
			story.tell(`the backend acknowledges ${operationId}`);
			return registry.record(operationId, { receipt: receiptOf(operationId), type: "accepted" });
		},
		claim: (operationId: string) => {
			story.tell(`the backend claims ${operationId} for submission`);
			return registry.claim(operationId).pipe(
				Effect.as("claimed"),
				Effect.catchTag("ProtocolFailure", (error) => Effect.succeed(`${error.backend}: ${error.message}`)),
			);
		},
		closeRun: (operationId: string) => {
			story.tell(`${operationId}'s scope closes`);
			const scope = scopes.get(operationId);
			return scope === undefined ? Effect.void : Scope.close(scope, Exit.void);
		},
		lookup: (operationId: string, reference?: string, backend?: string) =>
			registry.lookup(receiptOf(operationId, reference, backend)).pipe(Effect.catchTag("ProtocolFailure", (error) => Effect.succeed(error.message))),
		open: (operationId: string) =>
			Effect.gen(function* () {
				story.tell(`the backend opens ${operationId} before its provider acknowledges it`);
				const scope = yield* Scope.make();
				scopes.set(operationId, scope);
				yield* registry.register(operationId, `run:${operationId}`, `live ${operationId}`).pipe(Scope.provide(scope));
			}),
		reconcile: (operationId: string) => registry.reconcile(operationId),
		refuse: (operationId: string, evidence: string) => {
			story.tell(`the provider refuses ${operationId}`);
			return registry.record(operationId, { evidence, operationId, type: "not-accepted" });
		},
		unknownReason: () => Effect.succeed(UNKNOWN),
	}),
});
