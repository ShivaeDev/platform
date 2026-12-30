import { Effect } from "effect";
import { HttpServerResponse } from "effect/http";
import { expect, it } from "vitest";
import { problemResponse } from "#problemResponse.ts";
import { AuthUnavailable, Conflict, TooManyRequests } from "#taxonomy.ts";

function answered(failure: Parameters<typeof problemResponse>[0]) {
	const response = HttpServerResponse.toClientResponse(problemResponse(failure));
	const answer = Effect.map(response.json, (body) => ({ body, status: response.status, type: response.headers["content-type"] }));
	return expect(Effect.runPromise(answer)).resolves;
}

it("a request rejection becomes an RFC 9457 problem with its status, standard title, public message and field", () =>
	answered(new Conflict({ field: "name", message: "Name is taken" })).toStrictEqual({
		body: { detail: "Name is taken", field: "name", status: 409, title: "Conflict", type: "about:blank" },
		status: 409,
		type: "application/problem+json",
	}));

it("a rate-limit rejection keeps its limiter key out of the problem", () =>
	answered(new TooManyRequests({ key: "203.0.113.9", message: "Slow down", retryAt: 1 })).toStrictEqual({
		body: { detail: "Slow down", status: 429, title: "Too Many Requests", type: "about:blank" },
		status: 429,
		type: "application/problem+json",
	}));

it("a server failure keeps its operator message out of the problem", () =>
	answered(new AuthUnavailable({ message: "auth provider at 10.0.0.4 timed out" })).toStrictEqual({
		body: { status: 503, title: "Service Unavailable", type: "about:blank" },
		status: 503,
		type: "application/problem+json",
	}));
