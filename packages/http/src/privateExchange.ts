import { Data, Effect, Exit, Option, Predicate, References, Tracer } from "effect";
import { HttpClient, HttpClientRequest, type HttpClientResponse, HttpTraceContext } from "effect/http";
import { isIdentifierSegment, replaceWhole } from "@shivaedev/errors/maskedPath.ts";
import { checkStatus } from "#checkStatus.ts";
import { isRemoteStatusError, type RemoteStatusError } from "#errors.ts";
import { parsedUrl } from "#parsedUrl.ts";

export const PRIVATE_PATH = "/REDACTED";

export class PrivateTransportFailure extends Data.TaggedError("PrivateTransportFailure") {}

export function loggedUrl(url: string, privatePath: boolean | undefined) {
	if (privatePath) {
		return shownUrl(url);
	}
	const parsed = parsedUrl(url);
	return parsed === undefined ? "<invalid>" : `${parsed.origin}${parsed.pathname}`;
}

export function shownUrl(url: string) {
	const parsed = parsedUrl(url);
	return parsed === undefined ? PRIVATE_PATH : `${parsed.protocol}//${parsed.host}${PRIVATE_PATH}`;
}

export interface PathScrub {
	readonly excerpt: (excerpt: string) => string;
	readonly text: (text: string) => string;
	readonly value: (value: unknown) => unknown;
}

const decodedPart = Option.liftThrowable(decodeURIComponent);
const parsedJson = Option.liftThrowable((text: string): unknown => JSON.parse(text));
function decoded(part: string) {
	return Option.getOrElse(decodedPart(part), () => part);
}

// Outside APIs often repeat the path or its ids in an error body, so a private client's failure loses the path and each segment that
// maskedPath takes for an id, wherever they stand whole, also decoded. Words such as `orders` stay; `v1` has a digit, so it counts as an id.
// A JSON excerpt arrives re-serialised, its long numbers already rounded, so it is scrubbed as JSON, with numbers compared as numbers.
export function scrubPath(url: string): PathScrub {
	const { pathname } = new URL(url, "http://outside.invalid");
	const ids = pathname.split("/").filter(isIdentifierSegment);
	const parts = [...new Set([pathname, ...ids].flatMap((part) => [part, decoded(part)]))]
		.filter((part) => part !== "/" && part !== "")
		.toSorted((a, b) => b.length - a.length);
	const numbers = new Set(
		ids
			.map(decoded)
			.filter((id) => /^\d+$/u.test(id))
			.map(Number),
	);
	function text(written: string) {
		return parts.reduce((scrubbed, part) => replaceWhole(scrubbed, part, "<redacted>"), written);
	}
	function value(json: unknown): unknown {
		if (typeof json === "string") {
			return text(json);
		}
		if (typeof json === "number") {
			return numbers.has(json) ? "<redacted>" : json;
		}
		if (Array.isArray(json)) {
			return json.map(value);
		}
		return Predicate.isObject(json) ? Object.fromEntries(Object.entries(json).map(([key, nested]) => [text(key), value(nested)])) : json;
	}
	function excerpt(scrubbed: string) {
		return Option.match(parsedJson(scrubbed), { onNone: () => text(scrubbed), onSome: (json) => JSON.stringify(value(json)) });
	}
	return { excerpt, text, value };
}

function describe(span: Tracer.Span | undefined, response: HttpClientResponse.HttpClientResponse) {
	return Effect.sync(() => {
		span?.attribute("http.response.status_code", response.status);
		span?.attribute("url.full", shownUrl(response.request.url));
		span?.attribute("server.address", parsedUrl(response.request.url)?.hostname);
	});
}

const exchanged = Effect.fnUntraced(function* (request: HttpClientRequest.HttpClientRequest, span: Tracer.Span | undefined) {
	const client = yield* HttpClient.HttpClient;
	const propagated = span !== undefined && (yield* HttpClient.TracerPropagationEnabled);
	const sent = propagated ? HttpClientRequest.setHeaders(request, HttpTraceContext.toHeaders(span)) : request;
	return yield* client.execute(sent).pipe(
		Effect.tap((response) => describe(span, response)),
		Effect.flatMap((response) => checkStatus(response, { url: shownUrl(response.request.url) })),
		Effect.mapError((error) => (isRemoteStatusError(error) ? error : new PrivateTransportFailure())),
		Effect.tapError((error) => Effect.sync(() => span?.attribute("error.type", error._tag === "PrivateTransportFailure" ? "transport" : "status"))),
		Effect.provideService(HttpClient.TracerDisabledWhen, () => true),
	);
});

type Answer = Exit.Exit<HttpClientResponse.HttpClientResponse, RemoteStatusError | PrivateTransportFailure>;

class PrivateExchangeFailed extends Data.TaggedError("PrivateExchangeFailed")<{ readonly answer: Answer }> {
	override get message() {
		return "The outside API exchange failed";
	}
}

const traced = Effect.fnUntraced(function* (request: HttpClientRequest.HttpClientRequest) {
	const answer = yield* Effect.exit(exchanged(request, yield* Effect.orDie(Effect.currentSpan)));
	return Exit.isSuccess(answer) ? answer : yield* new PrivateExchangeFailed({ answer });
});

// Effect's own client span records the path it sends, so a private path gets this span instead, with the method, the host and the status.
// It follows Effect's client switches, and a failed exchange fails the span with PrivateExchangeFailed, whose message quotes no body.
export const privateExchange = Effect.fnUntraced(function* (request: HttpClientRequest.HttpClientRequest) {
	const enabled = (yield* References.TracerEnabled) && !(yield* Tracer.DisablePropagation) && !(yield* HttpClient.TracerDisabledWhen)(request);
	if (!enabled) {
		return yield* exchanged(request, undefined);
	}
	const attributes = { "http.request.method": request.method, "url.path": PRIVATE_PATH };
	const answer = yield* traced(request).pipe(
		Effect.withSpan(`http.client ${request.method}`, { attributes, kind: "client" }),
		Effect.catchTag("PrivateExchangeFailed", (failed) => Effect.succeed(failed.answer)),
	);
	return yield* answer;
});
