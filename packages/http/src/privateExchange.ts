import { Data, Effect, Exit, Predicate, References, Tracer } from "effect";
import { HttpClient, HttpClientRequest, type HttpClientResponse, HttpTraceContext } from "effect/http";
import { isIdentifierSegment, replaceWhole } from "@shivaedev/errors/maskedPath.ts";
import { checkStatus } from "#checkStatus.ts";
import { isRemoteStatusError, type RemoteStatusError } from "#errors.ts";

export const PRIVATE_PATH = "/REDACTED";

export class PrivateTransportFailure extends Data.TaggedError("PrivateTransportFailure") {}

export function loggedUrl(url: string, privatePath: boolean | undefined) {
	const parsed = URL.parse(url);
	if (privatePath) {
		return shownUrl(url);
	}
	return parsed === null ? "<invalid>" : `${parsed.origin}${parsed.pathname}`;
}

export function shownUrl(url: string) {
	const parsed = URL.parse(url);
	return parsed === null ? PRIVATE_PATH : `${parsed.protocol}//${parsed.host}${PRIVATE_PATH}`;
}

export interface PathScrub {
	readonly text: (text: string) => string;
	readonly value: (value: unknown) => unknown;
}

// Outside APIs often repeat the path or its ids in an error body, so a private client's failure loses the path and each of its ids,
// wherever they stand whole; words such as `orders` or `v1` stay.
export function scrubPath(url: string): PathScrub {
	const { pathname } = new URL(url, "http://outside.invalid");
	const parts = [pathname, ...pathname.split("/").filter(isIdentifierSegment)].filter((part) => part !== "/").toSorted((a, b) => b.length - a.length);
	function text(excerpt: string) {
		return parts.reduce((scrubbed, part) => replaceWhole(scrubbed, part, "<redacted>"), excerpt);
	}
	function value(decoded: unknown): unknown {
		if (typeof decoded === "string") {
			return text(decoded);
		}
		if (Array.isArray(decoded)) {
			return decoded.map(value);
		}
		return Predicate.isObject(decoded) && Object.getPrototypeOf(decoded) === Object.prototype
			? Object.fromEntries(Object.entries(decoded).map(([key, nested]) => [key, value(nested)]))
			: decoded;
	}
	return { text, value };
}

function describe(span: Tracer.Span | undefined, response: HttpClientResponse.HttpClientResponse) {
	return Effect.sync(() => {
		span?.attribute("http.response.status_code", response.status);
		span?.attribute("url.full", shownUrl(response.request.url));
		span?.attribute("server.address", URL.parse(response.request.url)?.hostname);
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
