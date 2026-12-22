import { Cause, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { browserTraceExport } from "#test/app-host/browserTraceExport.ts";
import { close } from "#test/app-host/lifecycle.ts";
import { type HostState, io } from "#test/app-host/state.ts";
import { attributesOf } from "#test/app-host/traceVerbs.ts";
import { asks } from "#test/notes-app/asks.ts";

type Headers = Readonly<Record<string, string>>;

const PATHS = { error: "/_platform/errors", trace: BROWSER_TRACES_PATH };
const PROXIED = { "x-forwarded-host": "www.notes.example", "x-forwarded-proto": "https" };

export function pageReportVerbs(host: HostState, tell: (line: string) => void) {
	function send(report: keyof typeof PATHS, headers: Headers, body: string, method = "POST") {
		return Effect.suspend(() => asks(host.url, PATHS[report], { body, headers: { "content-type": "application/json", ...headers }, method }));
	}
	return {
		pageAsksToPost: (report: keyof typeof PATHS, origin: string) => {
			tell(`a page from ${origin} asks through the proxy whether it may post its ${report}`);
			const asked = { "access-control-request-headers": "content-type", "access-control-request-method": "POST" };
			return send(report, { ...PROXIED, ...asked, origin }, "", "OPTIONS");
		},
		pageErrorLogs: () =>
			Effect.sync(() =>
				host.logs.logs
					.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
					.map(({ annotations, cause, level, message }) => ({
						level,
						text: `${String(message)}\n${Cause.pretty(cause)}`,
						user: annotations["user.id"],
					})),
			),
		pageErrorSpans: () =>
			Effect.sync(() =>
				(host.receiver?.spans ?? [])
					.filter(({ name }) => name === "effect.error")
					.map(({ attributes, events }) => ({
						attributes: attributesOf(attributes),
						exceptions: events.filter(({ name }) => name === "exception").map((event) => attributesOf(event.attributes)),
					})),
			),
		pagePosts: (report: keyof typeof PATHS, origin: string) => {
			tell(`a page from ${origin} posts its ${report} through the proxy`);
			const body = { error: JSON.stringify({ kind: "error", message: "Cannot open the note", url: `${origin}/notes` }), trace: browserTraceExport };
			return send(report, { ...PROXIED, origin }, body[report]);
		},
		postsPageError: (device: string, message: string, { headers = {}, ...report }: { headers?: Headers; kind?: string; stack?: string } = {}) => {
			tell(`${device}'s page reports the error ${message.slice(0, 80)}`);
			const url = "https://www.notes.example/notes/12345/edit?token=hidden-url-token";
			const cookie = device === "a visitor" ? {} : { cookie: `session=${encodeURIComponent(device)}` };
			return send("error", { ...cookie, ...headers }, JSON.stringify({ kind: "error", message, url, ...report }));
		},
		postsPageErrors: (count: number, address: string) => {
			tell(`the proxy passes on ${count} errors from ${address}, each naming another address before it`);
			const body = JSON.stringify({ kind: "error", message: "Cannot open the note", url: "https://www.notes.example/notes" });
			return Effect.forEach(
				Array.from({ length: count }, (_, index) => `198.51.100.${index}, ${address}`),
				(forwarded) => send("error", { "x-forwarded-for": forwarded }, body),
			).pipe(Effect.map((answers) => [...new Set(answers.map(({ status }) => status))]));
		},
		postsPageTrace: (body: string, contentType = "application/json") => {
			tell(`a page posts ${body.length} characters of ${contentType} as its trace`);
			return send("trace", { "content-type": contentType }, body);
		},
		stops: () => {
			tell("the app stops");
			return close(host);
		},
		tracesPage: () => {
			tell("a page's own tracer sends the span of a render");
			const tracer = OtlpTracer.layer({ resource: { serviceName: "notes-page" }, url: `${host.url}${BROWSER_TRACES_PATH}` }).pipe(
				Layer.provide(OtlpSerialization.layerJson),
				Layer.provide(FetchHttpClient.layer),
			);
			const span = Effect.void.pipe(
				Effect.withSpan("page render", {
					attributes: {
						"app.note": "kept-page-note",
						password: "hidden-page-password",
						"url.full": "https://www.notes.example/notes?token=hidden-page-url-token",
						"url.query": "draft=hidden-page-query",
					},
				}),
			);
			return io(() => Effect.runPromise(Effect.provide(span, tracer)));
		},
	};
}
