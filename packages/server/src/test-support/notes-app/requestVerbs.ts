import * as NodeWs from "@effect/platform-node/NodeWS";
import { Deferred, Effect, Fiber, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { TestClock } from "effect/testing";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { passes, untilTimer, watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { type Asked, asks } from "#test/app-host/asks.ts";
import type { HostState } from "#test/app-host/state.ts";
import { browserTraceExport } from "#test/notes-app/browserTraceExport.ts";

type Headers = Readonly<Record<string, string>>;

interface Call {
	readonly payload?: Readonly<Record<string, unknown>> | null;
	readonly tag: string;
}

interface Sending {
	readonly chunked?: boolean;
	readonly headers?: Headers;
	readonly unfinished?: boolean;
}

const REPORTS = { error: "/_platform/errors", trace: BROWSER_TRACES_PATH };
const PROXIED = { "x-forwarded-host": "www.notes.example", "x-forwarded-proto": "https" };
const NOTE = "https://www.notes.example/notes/12345/edit?token=hidden-url-token";

function cookieOf(device: string): Headers {
	return device === "a visitor" ? {} : { cookie: `session=${encodeURIComponent(device)}` };
}

// The bare requests that a browser, a proxy or a stranger sends, header by header.
export function requestVerbs(host: HostState, tell: (line: string) => void) {
	function asksFor(path: string, asked: Asked = {}) {
		tell(`somebody sends ${asked.method ?? "GET"} ${path} with ${JSON.stringify(asked.headers ?? {})}`);
		return Effect.suspend(() => asks(host.url, path, asked));
	}
	function calls(calling: readonly Call[], device: string, { chunked = false, headers, unfinished = false }: Sending = {}) {
		const how = `${chunked ? ", in chunks" : ""}${unfinished ? ", without the last newline" : ""}`;
		tell(`${device} posts ${calling.map(({ tag }) => tag).join(" and ")}${how} with ${JSON.stringify(headers ?? {})}`);
		const lines = calling.map((call, index) => JSON.stringify({ _tag: "Request", headers: [], id: String(index + 1), payload: null, ...call }));
		return Effect.suspend(() =>
			asks(host.url, "/rpc", {
				body: `${lines.join("\n")}${unfinished ? "" : "\n"}`,
				chunked,
				headers: { "content-type": "application/ndjson", ...cookieOf(device), ...headers },
				method: "POST",
			}),
		);
	}
	function reports(report: keyof typeof REPORTS, headers: Headers, body: string, method = "POST") {
		tell(`a page sends ${method} ${REPORTS[report]} with ${JSON.stringify(headers)}: ${body.slice(0, 120)}`);
		return Effect.suspend(() => asks(host.url, REPORTS[report], { body, headers: { "content-type": "application/json", ...headers }, method }));
	}
	function pageError(message: string, report: { readonly id?: string; readonly kind?: string; readonly stack?: string } = {}) {
		return JSON.stringify({ kind: "error", message, url: NOTE, ...report });
	}
	return {
		asksFor,
		asksWhileDatabaseStalls: Effect.fnUntraced(function* (path: string, asked: Asked) {
			// An earlier answer started the same timer, and a watch of its own hears only the one that starts now.
			yield* watchedClock;
			const answer = yield* asksFor(path, asked).pipe(Effect.forkScoped);
			yield* untilTimer("2 seconds");
			const given = yield* passes("2 seconds", TestClock.withLive(Effect.timeoutOption(Fiber.join(answer), "2 seconds")));
			return Option.getOrElse(given, () => "no answer");
		}, Effect.scoped),
		callsTogether: calls,
		opensSocket: (device: string, headers: Headers) => {
			tell(`${device}'s browser opens a socket with ${JSON.stringify(headers)}`);
			return Effect.callback<string>((resume) => {
				const socket = new NodeWs.WebSocket(`${host.url.replace(/^http/u, "ws")}/rpc`, { headers: { ...cookieOf(device), ...headers } });
				socket.once("open", () => {
					socket.close();
					resume(Effect.succeed("opened"));
				});
				socket.once("unexpected-response", (_request, response) => {
					response.resume();
					resume(Effect.succeed(`refused with ${response.statusCode}`));
					socket.terminate();
				});
				socket.on("error", (error) => resume(Effect.die(error)));
			});
		},
		pageAsksToPost: (report: keyof typeof REPORTS, origin: string) => {
			const asked = { "access-control-request-headers": "content-type", "access-control-request-method": "POST" };
			return reports(report, { ...PROXIED, ...asked, origin }, "", "OPTIONS");
		},
		pagePosts: (report: keyof typeof REPORTS, origin: string) =>
			reports(report, { ...PROXIED, origin }, { error: pageError("Cannot open the note"), trace: browserTraceExport }[report]),
		phoneSends: (what: string, frame?: string) => {
			tell(`somebody opens a phone's socket and sends ${what}`);
			return Effect.gen(function* () {
				const opened = yield* Deferred.make<void>();
				const closed = yield* Deferred.make<string>();
				const socket = new globalThis.WebSocket(`${host.url.replace(/^http/u, "ws")}/rpc?auth=frame`);
				socket.addEventListener("open", () => Effect.runSync(Deferred.succeed(opened, undefined)));
				socket.addEventListener("close", ({ code, reason }) => Effect.runSync(Deferred.succeed(closed, `closed with ${code}: ${reason}`)));
				yield* Effect.addFinalizer(() => Effect.sync(() => socket.close()));
				yield* Deferred.await(opened);
				if (frame === undefined) {
					yield* untilTimer("5 seconds");
					yield* TestClock.adjust("5 seconds");
				} else {
					socket.send(frame);
				}
				return yield* Deferred.await(closed);
			}).pipe(Effect.scoped);
		},
		posts: (device: string, headers: Headers) =>
			Effect.map(calls([{ payload: {}, tag: "theme.current" }], device, { headers }), ({ status }) =>
				status === 200 ? "answered" : `refused with ${status}`,
			),
		postsPageError: (
			device: string,
			message: string,
			{ headers = {}, ...report }: { headers?: Headers; id?: string; kind?: string; stack?: string } = {},
		) => reports("error", { ...cookieOf(device), ...headers }, pageError(message, report)),
		postsPageErrors: (count: number, address: string) =>
			Effect.map(
				Effect.forEach(Array.from({ length: count }), (_, index) =>
					reports("error", { "x-forwarded-for": `198.51.100.${index}, ${address}` }, pageError("Cannot open the note")),
				),
				(answers) => [...new Set(answers.map(({ status }) => status))],
			),
		postsPageTrace: (body: string, contentType = "application/json") => reports("trace", { "content-type": contentType }, body),
		tracesPage: () => {
			tell("a page's own tracer sends the span of a render");
			const tracer = OtlpTracer.layer({ resource: { serviceName: "notes-page" }, url: `${host.url}${BROWSER_TRACES_PATH}` }).pipe(
				Layer.provide([OtlpSerialization.layerJson, FetchHttpClient.layer]),
			);
			const attributes = {
				"app.note": "kept-page-note",
				password: "hidden-page-password",
				"url.full": "https://www.notes.example/notes?token=hidden-page-url-token",
				"url.query": "draft=hidden-page-query",
			};
			return Effect.scoped(
				Effect.flatMap(Layer.build(tracer), (context) =>
					Effect.void.pipe(Effect.withSpan("page render", { attributes }), Effect.provideContext(context)),
				),
			);
		},
	};
}
