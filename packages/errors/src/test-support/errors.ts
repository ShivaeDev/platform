import { inspect } from "node:util";
import { Cause, Context, Deferred, Effect, ErrorReporter, type Exit, Fiber, Layer, Logger, References, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { redactingLogger } from "#adapters/redactingLogger.ts";
import { BoundaryWording } from "#BoundaryWording.ts";
import { rpcBoundary } from "#boundary.ts";
import { redactingErrorReporter } from "#redactCause.ts";
import { Conflict, InternalServerError, ServiceUnavailable } from "#taxonomy.ts";
import { observe, Rejection, RequestDetails, recordingReporter } from "#test/errorObservations.ts";

interface Pending {
	readonly complete: Deferred.Deferred<string>;
	readonly fiber: Fiber.Fiber<string, unknown>;
}

export const errors = storyKit({
	create: () => {
		const recording = recordingReporter();
		const request: {
			boundary: (operation: Effect.Effect<string, unknown>) => Effect.Effect<string, unknown>;
			last: Exit.Exit<string, unknown> | undefined;
			pending: Pending | undefined;
			releaseFault: unknown;
			wording: typeof BoundaryWording.Service;
		} = {
			boundary: rpcBoundary(Rejection, { unexpected: (message) => new InternalServerError({ message }) }),
			last: undefined,
			pending: undefined,
			releaseFault: undefined,
			wording: {},
		};
		const logged: string[] = [];
		return {
			...request,
			...recording,
			logged,
		};
	},
	name: "errors boundary and reporting",
	stages: ["configuration"],
	verbs: (state, story) => {
		const recording = Logger.make(({ cause, fiber, message: logged }) => {
			state.logged.push(inspect({ annotations: fiber.getRef(References.CurrentLogAnnotations), cause, message: logged }, { depth: null }));
		});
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
			logFault: (message: string, fault: unknown) => {
				story.tell("the application logs a failure with a password annotation through the redacting logger");
				return Effect.logError(message, Cause.fail(fault)).pipe(
					Effect.annotateLogs({ password: "annotation-plaintext", requestId: "request-7" }),
					Effect.provide(Logger.layer([redactingLogger(recording)])),
				);
			},
			loggedLines: () => Effect.sync(() => [...state.logged]),
			recordedReports: () => Effect.sync(() => [...state.reports]),
			release: (value: string) => {
				story.tell("the request finishes and releases its resource");
				return Effect.gen(function* () {
					const request = pending();
					yield* Deferred.succeed(request.complete, value);
					yield* run(Fiber.join(request.fiber));
				});
			},
			reportFault: (kind: "failure" | "defect", value: unknown) => {
				story.tell(`the application reports a ${kind} with request details`);
				return (kind === "failure" ? Effect.fail(value) : Effect.die(value)).pipe(
					Effect.catchCause((cause) =>
						ErrorReporter.report(Cause.annotate(cause, Context.make(RequestDetails, { password: "annotation-plaintext" }))),
					),
					Effect.provide(ErrorReporter.layer([redactingErrorReporter(state.reporter)])),
				);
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
	return errors.trait("configuration", "releasing the request's resource raises a defect", (state) => {
		state.releaseFault = fault;
	});
}

export function unavailableFallback(message: string) {
	return errors.trait(
		"configuration",
		"the application words unexpected failures in BoundaryWording, and the boundary answers them as ServiceUnavailable",
		(state) => {
			state.boundary = rpcBoundary(Rejection, { unexpected: (text) => new ServiceUnavailable({ message: text }) });
			state.wording = { message };
		},
	);
}

export class StorageBusy extends Schema.TaggedError<StorageBusy>()("StorageBusy", { message: Schema.String }) {
	get isRetryable(): boolean {
		return true;
	}
}

export function declaresStorageBusy() {
	return errors.trait("configuration", "the RPC declares StorageBusy, a failure that states it is retryable", (state) => {
		state.boundary = rpcBoundary(Schema.Union([Rejection, StorageBusy]), { unexpected: (message) => new InternalServerError({ message }) });
	});
}

export function declaresNoServiceUnavailable() {
	return errors.trait("configuration", "the RPC declares Conflict and InternalServerError but not ServiceUnavailable", (state) => {
		state.boundary = rpcBoundary(Schema.Union([Conflict, InternalServerError]), { unexpected: (message) => new InternalServerError({ message }) });
	});
}
