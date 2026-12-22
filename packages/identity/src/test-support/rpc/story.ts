import { inspect } from "node:util";
import { Cause, Effect, ErrorReporter, Exit, Layer, Option, Predicate } from "effect";
import { Headers } from "effect/http";
import { Rpc, RpcClient, RpcMessage } from "effect/rpc";
import { redactingErrorReporter } from "@shivaedev/errors/redactCause.ts";
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import * as taxonomy from "@shivaedev/errors/taxonomy.ts";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { RequestTracing } from "#middleware.ts";
import { type RequestTracingOptions, requestTracingLayer } from "#server/tracing.ts";
import { Api, handlers, Invalid, type Rejection, registration, SECRETS, type StorageFault } from "#test/rpc/api.ts";
import { httpClient, recorder, rpcHttp, serve } from "#test/rpc/harness.ts";

const GENERATED_ID = /^[0-9a-f]{32}$/u;
const decodedClasses = [
	Invalid,
	taxonomy.BadRequest,
	taxonomy.Conflict,
	taxonomy.Forbidden,
	taxonomy.InternalServerError,
	taxonomy.NotFound,
	taxonomy.PreconditionFailed,
	taxonomy.ServiceUnavailable,
	taxonomy.TooManyRequests,
];

function rejectionWords(error: unknown) {
	if (!Predicate.hasProperty(error, "_tag")) {
		return errorWords(error);
	}
	if (!(error instanceof Error && decodedClasses.some((decoded) => error instanceof decoded))) {
		return `undecoded ${String(error._tag)}`;
	}
	const cause = error.cause === undefined ? "" : ` because of ${String(error.cause)}`;
	const field = Option.match(rejectedField(error), { onNone: () => "", onSome: (rejected) => ` on ${rejected.field}` });
	return `${String(error._tag)}${field}: ${error.message}${cause}`;
}

function described(defect: unknown) {
	return defect instanceof Error ? { cause: defect.cause, message: defect.message, ...Object.fromEntries(Object.entries(defect)) } : defect;
}

function causeOf(error: unknown) {
	return Predicate.hasProperty(error, "cause") && Cause.isCause(error.cause) ? described(Cause.squash(error.cause)) : described(error);
}

function logLine({ annotations, cause, level, message }: RecordedLog) {
	const defects = annotations["rpc.defect"];
	return {
		defects: Array.isArray(defects) ? defects.map(described) : cause.reasons.filter(Cause.isFailReason).map(({ error }) => described(error)),
		failure: annotations["rpc.failure"],
		level,
		message: String(message),
		method: annotations["rpc.method"],
		payload: annotations["rpc.payload"],
		stacks: cause.reasons.flatMap((reason) => {
			const error = Cause.isFailReason(reason) ? reason.error : undefined;
			return error instanceof Error ? [error.stack] : [];
		}),
	};
}

const start = Effect.fnUntraced(function* (options: RequestTracingOptions) {
	const recorded = yield* recorder;
	const reported: { readonly beforeReply: boolean; readonly error: unknown; readonly severity: string }[] = [];
	const answers: unknown[] = [];
	const reporter = ErrorReporter.make(({ error, severity }) => reported.push({ beforeReply: answers.length === 0, error, severity }));
	const tracing = requestTracingLayer(options);
	const app = serve(
		rpcHttp(Api).pipe(Layer.provide([...handlers, tracing]), Layer.provide(Layer.merge(recorded.layer, ErrorReporter.layer([reporter])))),
	);
	yield* Effect.addFinalizer(() => Effect.promise(() => app.dispose()));
	const middleware = yield* RequestTracing.pipe(Effect.provide(tracing));
	return { ...recorded, answers, client: yield* RpcClient.make(Api).pipe(Effect.provide(httpClient(app, {}))), middleware, reported };
});

type Server = Effect.Success<ReturnType<typeof start>>;

export const requests = storyKit({
	after: {
		*configured(state) {
			state.server = yield* start(state.options);
		},
	},
	clock: "test",
	create: () => {
		const state: { readonly generated: string[]; options: RequestTracingOptions; server?: Server } = { generated: [], options: {} };
		return state;
	},
	inspect: ({ server }) => ({ annotations: server?.logs.map((log) => log.annotations) }),
	name: "requests of an anonymous caller over RPC",
	stages: ["configured"],
	verbs: (state, story) => {
		const { server } = state;
		if (server === undefined) {
			throw new Error("The RPC server has not started");
		}
		const { answers, client, layer, logs, middleware, reported, spans } = server;
		function call<A, E>(line: string, request: Effect.Effect<A, E>) {
			story.tell(line);
			return Effect.exit(request).pipe(
				Effect.tap((exit) => Effect.sync(() => answers.push(exit))),
				Effect.flatten,
				(effect) => answered(effect, rejectionWords),
			);
		}
		function serverSpans(name: string) {
			return spans.filter((span) => span.kind === "server" && span.name === name);
		}
		function labelled(requestId: string) {
			if (!GENERATED_ID.test(requestId)) {
				return requestId;
			}
			state.generated.push(...(state.generated.includes(requestId) ? [] : [requestId]));
			return `generated id ${state.generated.indexOf(requestId) + 1}`;
		}
		return {
			asksOutside: () => call("the caller asks for something that an outside service refuses in plain text", client.AskOutside()),
			cancels: () => {
				story.tell("the caller cancels a request");
				return middleware(Effect.interrupt, {
					client: new Rpc.ServerClient(1),
					headers: Headers.empty,
					payload: undefined,
					remoteParentSpan: undefined,
					requestId: RpcMessage.RequestId(1),
					rpc: Rpc.make("Cancelled"),
				}).pipe(Effect.provide(layer), answered);
			},
			crashes: () => call("the caller sends a registration with secrets to an operation that dies", client.Crash(registration)),
			echoes: (requestId?: string) =>
				call(
					`the caller sends ${requestId === undefined ? "no request id" : `the request id ${JSON.stringify(requestId.slice(0, 40))}`}`,
					client.Echo(undefined, { headers: requestId === undefined ? {} : { "x-request-id": requestId } }).pipe(Effect.map(labelled)),
				),
			loggedBy: (method: string) => Effect.sync(() => logs.map(logLine).filter((line) => line.method === method)),
			registers: () => call("the caller registers alice, whose email is taken, with secrets in the payload", client.Register(registration)),
			renames: (rejectWith: Rejection) => call(`the caller renames a profile and meets ${rejectWith}`, client.Rename({ rejectWith })),
			reportOf: (defect: Error) => {
				story.tell("an error of the app passes through the redacting error reporter");
				const heard: unknown[] = [];
				const inner = ErrorReporter.make(({ error }) => heard.push(error));
				return Effect.withFiber((fiber) =>
					Effect.sync(() => {
						redactingErrorReporter(inner).report({ cause: Cause.die(defect), fiber, timestamp: 0n });
						return heard;
					}),
				);
			},
			reports: () => Effect.sync(() => reported.map(({ error, ...report }) => ({ ...report, error: described(error) }))),
			requestIds: (method: string) =>
				Effect.sync(() => ({
					logs: logs.filter(({ annotations }) => annotations["rpc.method"] === method).map(({ annotations }) => annotations.requestId),
					spans: serverSpans(method).map(({ attributes }) => attributes.get("request.id")),
				})),
			saves: (storage: StorageFault) => call(`the caller saves a profile while storage ${storage}`, client.Save({ storage })),
			secretsSeen: () =>
				Effect.sync(() => {
					function secretsIn(value: unknown) {
						const text = inspect(value, { depth: 20 });
						return SECRETS.filter((secret) => text.includes(secret));
					}
					return { "caller": secretsIn(answers), "error reporter": secretsIn(reported), logs: secretsIn(logs) };
				}),
			traced: (method: string) =>
				Effect.sync(() =>
					serverSpans(method).map(({ status }) =>
						status._tag === "Ended" && Exit.isFailure(status.exit) ? causeOf(Cause.squash(status.exit.cause)) : "not failed",
					),
				),
		};
	},
});

export function tracePolicy(line: string, options: RequestTracingOptions) {
	return requests.trait("configured", line, (state) => {
		state.options = options;
	});
}
