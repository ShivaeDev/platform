import { Effect } from "effect";
import { HttpEffect, HttpServerResponse } from "effect/http";

const ALWAYS = { "referrer-policy": "strict-origin-when-cross-origin", "x-content-type-options": "nosniff" };
const HTTPS_FOR_A_YEAR = { "strict-transport-security": "max-age=31536000" };

// It runs before every answer leaves, a refusal by the server included. A route that sets one of these itself keeps its own.
export const securityHeaders = HttpEffect.withPreResponseHandler((request, response) => {
	// Only the proxy knows whether the person came over https, and a header that somebody forges reaches only them.
	const secure = request.headers["x-forwarded-proto"]?.startsWith("https") === true;
	return Effect.succeed(HttpServerResponse.setHeaders(response, { ...ALWAYS, ...(secure ? HTTPS_FOR_A_YEAR : {}), ...response.headers }));
});
