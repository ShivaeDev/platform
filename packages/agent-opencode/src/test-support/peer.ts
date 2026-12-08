import { type Cause, Effect, Queue, Stream } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { type FakeHttpReply, type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";

function sessionProperties(session: string, type: string, properties: Readonly<Record<string, unknown>>) {
	let field: string | undefined;
	if (type === "message.updated") {
		field = "info";
	}
	if (type === "message.part.updated") {
		field = "part";
	}
	const nested = field === undefined ? undefined : properties[field];
	if (field !== undefined && typeof nested === "object" && nested !== null) {
		return { ...properties, [field]: { ...nested, "sessionID": session } };
	}
	return { ...properties, "sessionID": session };
}

function pathname(request: FakeHttpRequest) {
	return new URL(request.path, "http://peer").pathname;
}

function isEventStream(request: FakeHttpRequest) {
	return pathname(request) === "/global/event";
}

export interface RequestRecord {
	readonly body: unknown;
	readonly directory: string | null;
	readonly method: string;
	readonly path: string;
}

export const scriptedPeer = Effect.gen(function* () {
	const requests = yield* Queue.unbounded<RequestRecord>();
	const configurations = yield* Queue.unbounded<string>();
	const streams = new Set<Queue.Queue<string, Cause.Done>>();
	let nextSession = 0;
	let promptRefused = false;
	let catalogueOversized = false;
	function record(request: FakeHttpRequest) {
		const text = request.body.toString();
		const body: unknown = text === "" ? undefined : JSON.parse(text);
		Queue.offerUnsafe(requests, { body, directory: request.query.get("directory"), method: request.method, path: pathname(request) });
		return text;
	}
	function catalogue(request: FakeHttpRequest): FakeHttpReply {
		record(request);
		// A valid catalogue past the adapter's 8 MiB read limit, so only the limit can refuse it.
		const padding = catalogueOversized ? { padding: "x".repeat(9 * 1024 * 1024) } : {};
		return {
			body: {
				default: { acme: "fast" },
				providers: [{ id: "acme", models: { fast: { id: "fast", name: "Fast", variants: { careful: {} } } } }],
				...padding,
			},
		};
	}
	const events = Stream.callback<string>((queue) =>
		Effect.gen(function* () {
			streams.add(queue);
			yield* Effect.addFinalizer(() => Effect.sync(() => streams.delete(queue)));
			Queue.offerUnsafe(queue, ": connected\n\n");
		}),
	);
	const server = yield* fakeHttpService({
		routes: {
			// The provider holds this request open for its lifetime, so its close marks the process gone.
			alive: { path: "/peer/alive", reply: () => ({}) },
			catalogue: { path: "/config/providers", reply: catalogue },
			config: {
				method: "POST",
				path: "/peer/config",
				reply: (request) => {
					Queue.offerUnsafe(configurations, record(request));
					return { body: {} };
				},
			},
			events: { path: "/global/event", reply: () => ({ chunks: Stream.toAsyncIterable(events), headers: { "content-type": "text/event-stream" } }) },
			newSession: {
				method: "POST",
				path: "/session",
				reply: (request) => {
					record(request);
					nextSession += 1;
					return { body: { directory: "/project", id: `session-${nextSession}` } };
				},
			},
			prompt: {
				method: "POST",
				path: "/session/:session/prompt_async",
				reply: (request) => {
					record(request);
					return promptRefused
						? { body: { error: "refused" }, status: HttpStatus.fromLiteral("BadRequest") }
						: { status: HttpStatus.fromLiteral("NoContent") };
				},
			},
			read: {
				path: "/:path*",
				reply: (request) => {
					record(request);
					return { body: { directory: "/project", id: pathname(request).split("/").at(-1) } };
				},
			},
			write: {
				method: "POST",
				path: "/:path*",
				reply: (request) => {
					record(request);
					return { status: HttpStatus.fromLiteral("NoContent") };
				},
			},
		},
	});
	yield* server.stall("alive");
	return {
		closeEvents: () =>
			Effect.sync(() => {
				for (const stream of streams) {
					Queue.endUnsafe(stream);
				}
			}),
		configuration: Queue.take(configurations),
		dropsPromptAcknowledgements: server.scriptFault("prompt", { kind: "drop" }, { phase: "after", repeat: true }),
		emit: (session: string, type: string, properties: Readonly<Record<string, unknown>> = {}) =>
			Effect.sync(() => {
				const scoped = sessionProperties(session, type, properties);
				const frame = JSON.stringify({ payload: { properties: scoped, type } });
				for (const stream of streams) {
					Queue.offerUnsafe(stream, `data: ${frame}\n\n`);
				}
			}),
		eventStreamsAfterClose: () =>
			Effect.gen(function* () {
				for (const open of server.requests.filter((request) => isEventStream(request) && request.status === "pending")) {
					yield* server.untilAbandoned((request) => request === open, { name: "an open event stream closed" });
				}
				return server.requests.filter((request) => isEventStream(request) && request.status === "pending").length;
			}),
		oversizedCatalogue: Effect.sync(() => {
			catalogueOversized = true;
		}),
		refusesPrompts: Effect.sync(() => {
			promptRefused = true;
		}),
		request: Queue.take(requests),
		serverStopped: () =>
			server.untilAbandoned((request) => pathname(request) === "/peer/alive", { name: "the provider process stopped" }).pipe(Effect.as("stopped")),
		stallsCatalogue: server.hold("catalogue"),
		url: server.url,
	};
});
