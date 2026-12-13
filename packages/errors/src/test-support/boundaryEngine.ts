import { inspect } from "node:util";
import { Cause, Deferred, Effect, ErrorReporter, type Exit, Fiber, Layer, Logger, Schema } from "effect";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { BoundaryWording } from "#BoundaryWording.ts";
import { rpcBoundary } from "#rpcBoundary.ts";
import { Conflict, InternalServerError } from "#taxonomy.ts";
import { observe, Rejection, recordingReporter } from "#test/errorObservations.ts";

interface Pending {
	readonly complete: Deferred.Deferred<string>;
	readonly fiber: Fiber.Fiber<string, unknown>;
}

export const boundaryEngine = storyKit({
	*create() {
		const recording = recordingReporter();
		const request: {
			boundary: (operation: Effect.Effect<string, unknown>) => Effect.Effect<string, unknown>;
			last: Exit.Exit<string, unknown> | undefined;
			pending: Pending | undefined;
			releaseFault: unknown;
			wording: typeof BoundaryWording.Service;
		} = {
			boundary: rpcBoundary(Rejection),
			last: undefined,
			pending: undefined,
			releaseFault: undefined,
			wording: {},
		};
		const logged = yield* logRecorder;
		return {
			...request,
			...recording,
			logged,
		};
	},
	name: "RPC boundary and reporting",
	stages: ["configuration"],
	verbs: (state, story) => {
		const recording = state.logged.logger;
		// The boundary runs as in a native RPC server without the host, so its log lines reach a logger that masks nothing.
		const layer = Layer.merge(ErrorReporter.layer([state.reporter]), Logger.layer([recording]));
		function run(operation: Effect.Effect<string, unknown>) {
			return Effect.gen(function* () {
				state.last = yield* Effect.exit(state.boundary(operation)).pipe(Effect.provide(layer), Effect.provideService(BoundaryWording, state.wording));
			});
		}
		function pending() {
			if (state.pending === undefined) {
				throw new Error("Start a request before releasing or cancelling it");
			}
			return state.pending;
		}
		return {
			answer: () => Effect.sync(() => observe(state.last).answer),
			cancel: () => {
				story.tell("the caller cancels the request");
				return Effect.gen(function* () {
					const request = pending();
					yield* Fiber.interrupt(request.fiber);
					yield* run(Fiber.join(request.fiber));
				});
			},
			cancelled: () => Effect.sync(() => observe(state.last).cancelled),
			fault: (kind: "failure" | "defect", value: unknown) => {
				story.tell(`the request ends with a ${kind}`);
				return run(kind === "failure" ? Effect.fail(value) : Effect.die(value));
			},
			interruptedFailure: (value: unknown) => {
				story.tell("the request fails alongside an interruption");
				return run(Effect.failCause(Cause.combine(Cause.fail(value), Cause.interrupt(123))));
			},
			loggedLines: () =>
				Effect.sync(() => state.logged.logs.map(({ annotations, cause, message }) => inspect({ annotations, cause, message }, { depth: null }))),
			recordedReports: () => Effect.sync(() => [...state.reports]),
			release: (value: string) => {
				story.tell("the request finishes and releases its resource");
				return Effect.gen(function* () {
					const request = pending();
					yield* Deferred.succeed(request.complete, value);
					yield* run(Fiber.join(request.fiber));
				});
			},
			retainedFaults: () => Effect.sync(() => observe(state.last).retainedFaults),
			start: () => {
				story.tell("the request acquires a resource and waits for its result");
				return Effect.gen(function* () {
					const acquired = yield* Deferred.make<void>();
					const complete = yield* Deferred.make<string>();
					const operation = Effect.scoped(
						Effect.acquireRelease(Deferred.succeed(acquired, undefined), () =>
							state.releaseFault === undefined ? Effect.void : Effect.die(state.releaseFault),
						).pipe(Effect.andThen(Deferred.await(complete))),
					);
					const fiber = yield* Effect.forkScoped(operation);
					state.pending = { complete, fiber };
					yield* Deferred.await(acquired);
				});
			},
			succeed: (value: string) => {
				story.tell("the request succeeds");
				return run(Effect.succeed(value));
			},
			wireAnswer: () => Effect.sync(() => observe(state.last).wire),
		};
	},
});

export function releaseFails(fault: unknown) {
	return boundaryEngine.trait("configuration", "releasing the request's resource raises a defect", (state) => {
		state.releaseFault = fault;
	});
}

export function worded(message: string) {
	return boundaryEngine.trait("configuration", "the application words unexpected failures in BoundaryWording", (state) => {
		state.wording = { message };
	});
}

export function wordsOutages(unavailable: string) {
	return boundaryEngine.trait("configuration", "the application words only its outages in BoundaryWording", (state) => {
		state.wording = { unavailable };
	});
}

export class StorageBusy extends Schema.TaggedError<StorageBusy>()("StorageBusy", { message: Schema.String }) {
	get isRetryable(): boolean {
		return true;
	}
}

export function declaresStorageBusy() {
	return boundaryEngine.trait("configuration", "the RPC declares StorageBusy, a failure that states it is retryable", (state) => {
		state.boundary = rpcBoundary(Schema.Union([Rejection, StorageBusy]));
	});
}

export function declaresNoServiceUnavailable() {
	return boundaryEngine.trait("configuration", "the RPC declares Conflict and InternalServerError but not ServiceUnavailable", (state) => {
		state.boundary = rpcBoundary(Schema.Union([Conflict, InternalServerError]));
	});
}

export function missingElement() {
	return new Cause.NoSuchElementError();
}
