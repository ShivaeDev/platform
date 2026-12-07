import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { databaseHealth } from "#test/app-host/database.ts";
import { assets } from "#test/app-host/options.ts";
import { postgresHost } from "#test/app-host/story.ts";

const healthy = { body: "", cacheControl: "no-store", contentType: null, status: HttpStatus.fromLiteral("OK") };
const unavailable = {
	body: JSON.stringify({ status: HttpStatus.fromLiteral("ServiceUnavailable"), title: "Service Unavailable", type: "about:blank" }),
	cacheControl: "no-store",
	contentType: "application/problem+json",
	status: HttpStatus.fromLiteral("ServiceUnavailable"),
};

for (const source of ["migrations", "services"] as const) {
	postgresHost.it(
		`health answers an empty uncacheable 200 beside the SPA without a session lookup while PostgreSQL from ${source} is reachable`,
		[databaseHealth(source), assets],
		function* ({ health, sessionLookups }) {
			yield* outcomes([
				["health", () => health(), healthy],
				["session lookups", () => sessionLookups(), []],
			]);
		},
	);

	postgresHost.it(
		`health answers an uncacheable 503 problem once PostgreSQL from ${source} goes down`,
		[databaseHealth(source)],
		function* ({ databaseGoesDown, health }) {
			expect(yield* health()).toEqual(healthy);

			yield* databaseGoesDown();

			expect(yield* health()).toEqual(unavailable);
		},
	);

	postgresHost.it(
		`health answers 200 again once PostgreSQL from ${source} recovers`,
		[databaseHealth(source)],
		function* ({ databaseGoesDown, databaseRecovers, health }) {
			yield* databaseGoesDown();
			expect(yield* health()).toEqual(unavailable);

			yield* databaseRecovers();

			expect(yield* health()).toEqual(healthy);
		},
	);

	postgresHost.it(
		`health answers 503 when PostgreSQL from ${source} stops answering`,
		[databaseHealth(source)],
		function* ({ databaseStopsAnswering, health, healthAfterProbeDeadline }) {
			expect(yield* health()).toEqual(healthy);

			yield* databaseStopsAnswering();

			expect(yield* healthAfterProbeDeadline()).toEqual(unavailable);
		},
	);
}
