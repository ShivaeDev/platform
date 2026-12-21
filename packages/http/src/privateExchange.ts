import { Data, Effect, Exit, References, Tracer } from "effect";
import { HttpClient, HttpClientRequest, type HttpClientResponse, HttpTraceContext } from "effect/http";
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

// Outside APIs often repeat the path or its ids in an error body, so a private client's excerpt loses every segment of the path it asked for.
export function scrubPath(url: string) {
	const { pathname } = new URL(url, "http://outside.invalid");
	const parts = [pathname, ...pathname.split("/")].filter((part) => part !== "" && part !== "/").toSorted((a, b) => b.length - a.length);
	return (text: string | undefined) => text && parts.reduce((scrubbed, part) => scrubbed.replaceAll(part, "<redacted>"), text);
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
	const sent = span === undefined ? request : HttpClientRequest.setHeaders(request, HttpTraceContext.toHeaders(span));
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
// A failed exchange fails the span with PrivateExchangeFailed, since the exchange's own failure message can quote the response body.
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
