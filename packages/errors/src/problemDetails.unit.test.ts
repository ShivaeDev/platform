import * as HttpStatus from "effect/http/HttpStatus";
import { expect, it } from "vitest";
import { problemDetails } from "#problemDetails.ts";
import { AuthUnavailable, Conflict, TooManyRequests } from "#taxonomy.ts";

it("a request rejection becomes an RFC 9457 problem with its status, standard title, public message and field", () => {
	expect(problemDetails(new Conflict({ field: "name", message: "Name is taken" }))).toStrictEqual({
		detail: "Name is taken",
		field: "name",
		status: HttpStatus.fromLiteral("Conflict"),
		title: "Conflict",
		type: "about:blank",
	});
});

it("a rate-limit rejection keeps its limiter key out of the problem", () => {
	expect(problemDetails(new TooManyRequests({ key: "203.0.113.9", message: "Slow down", retryAt: 1 }))).toStrictEqual({
		detail: "Slow down",
		status: HttpStatus.fromLiteral("TooManyRequests"),
		title: "Too Many Requests",
		type: "about:blank",
	});
});

it("a server failure keeps its operator message out of the problem", () => {
	expect(problemDetails(new AuthUnavailable({ message: "auth provider at 10.0.0.4 timed out" }))).toStrictEqual({
		status: HttpStatus.fromLiteral("ServiceUnavailable"),
		title: "Service Unavailable",
		type: "about:blank",
	});
});
