import { Effect } from "effect";
import { HttpEffect, HttpServerResponse } from "effect/http";

// A cache in front of the host may keep an answer without a rule by its file ending, such as .csv, and hand it to the next visitor. A page or
// drawing that somebody uploaded would run its scripts as the app, with the session of whoever opens it.
export const withSafeHeaders = HttpEffect.withPreResponseHandler((_request, response) =>
	Effect.succeed(
		HttpServerResponse.setHeaders(response, {
			"cache-control": "private, no-store",
			...(/html|xml/iu.test(response.headers["content-type"] ?? "") ? { "content-security-policy": "sandbox" } : {}),
			...response.headers,
		}),
	),
);
