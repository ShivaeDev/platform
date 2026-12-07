import { Deferred, Effect, Layer, Option, Ref, Schema, Stream } from "effect";
import { SecureRandom } from "effect/crypto";
import { Backend, type ConfiguredBackend } from "@shivaedev/agent/backend.ts";
import { Rejected, UnknownAcceptance } from "@shivaedev/agent/failures.ts";
import type { BackendReference, StartRequest } from "@shivaedev/agent/run.ts";
import { makeRunRegistry } from "@shivaedev/agent/runRegistry.ts";
import { openSession } from "#adapters/openSession.ts";
import { ClaudeProvider } from "#ClaudeProvider.ts";
import type { ClaudeOptions } from "#options.ts";
import { makeRunState, type RunState } from "#runState.ts";

const decodeEffort = Schema.decodeUnknownOption(Schema.Literals(["low", "medium", "high", "xhigh", "max"]));
export const makeClaudeBackend = Effect.fn("ClaudeCode.makeClaudeBackend")(function* (
	options: ClaudeOptions = {},
): Effect.fn.Return<ConfiguredBackend, never, ClaudeProvider | SecureRandom.SecureRandom> {
	const peer = yield* ClaudeProvider;
	const random = yield* SecureRandom.SecureRandom;
	const registry = yield* makeRunRegistry<RunState>("claude-code", {
		unknownReason: "No native acknowledgement in this backend instance; no replacement work was submitted",
	});
	const { lookup } = registry;
	const start = Effect.fn("ClaudeCode.start")(function* (request: StartRequest, resume?: typeof BackendReference.Type) {
		if (resume !== undefined && resume.version !== 1) {
			return yield* Effect.fail(new Rejected({ backend: "claude-code", message: "Unsupported native session reference version" }));
		}
		const effort = request.effort === undefined ? Option.none() : decodeEffort(request.effort);
		if (request.effort !== undefined && Option.isNone(effort)) {
			return yield* Effect.fail(new Rejected({ backend: "claude-code", message: `Unsupported Claude effort: ${request.effort}` }));
		}
		yield* registry.claim(request.operationId);
		const session = yield* openSession(request, options, Option.getOrUndefined(effort), resume?.value).pipe(
			Effect.provideService(ClaudeProvider, peer),
			Effect.provideService(SecureRandom.SecureRandom, random),
			Effect.mapError((error) => new UnknownAcceptance({ backend: "claude-code", message: error.message, operationId: request.operationId })),
		);
		const run = yield* makeRunState(request.operationId, session, registry);
		// Claude's receipt reference is the operation id, so the run is live under it before Claude acknowledges.
		yield* registry.register(request.operationId, request.operationId, run);
		yield* session
			.queue(request.input)
			.pipe(Effect.mapError((error) => new UnknownAcceptance({ backend: "claude-code", message: error.message, operationId: request.operationId })));
		return yield* Deferred.await(run.acknowledged);
	});
	return {
		backend: "claude-code",
		events: (receipt) => Stream.unwrap(Effect.map(lookup(receipt), (run) => run.events)),
		features: {
			imageInput: { reason: "This adapter accepts text input only", support: "unsupported" },
			interruption: {
				implementation: { interrupt: (receipt) => Effect.flatMap(lookup(receipt), (run) => run.session.interrupt) },
				support: "supported",
			},
			models: { reason: "Model discovery is not exposed; supply a provider model in the start request", support: "unsupported" },
			queuedInput: {
				implementation: { queue: (receipt, input) => Effect.flatMap(lookup(receipt), (run) => run.session.queue(input)) },
				support: "supported",
			},
			sessions: { implementation: { resume: (session, request) => start(request, session) }, support: "supported" },
			steering: {
				implementation: { steer: (receipt, input) => Effect.flatMap(lookup(receipt), (run) => run.session.queue(input, "now")) },
				support: "supported",
			},
			transcript: {
				implementation: {
					read: (receipt) =>
						Effect.gen(function* () {
							const run = yield* lookup(receipt);
							const events = yield* Ref.get(run.history);
							return { completeness: events.some((event) => event.type === "gap") ? "partial" : "complete", events } as const;
						}),
				},
				support: "supported",
			},
		},
		inspect: (receipt) =>
			Effect.gen(function* () {
				const found = yield* Effect.option(lookup(receipt));
				if (found._tag === "None") {
					return { reason: "This backend instance has no evidence; absence does not prove non-acceptance", type: "missing" } as const;
				}
				const error = yield* Ref.get(found.value.failure);
				if (error !== undefined) {
					return yield* Effect.fail(error);
				}
				return { state: yield* Ref.get(found.value.state), type: "known" } as const;
			}),
		reconcile: registry.reconcile,
		start,
	};
});

export function claudeCodeLayer(options: ClaudeOptions = {}) {
	return Layer.effect(Backend, makeClaudeBackend(options)).pipe(Layer.provide(ClaudeProvider.layer));
}
