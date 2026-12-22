import * as HttpStatus from "effect/http/HttpStatus";
import { SqlClient } from "effect/sql";
import { expect } from "vitest";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { failedRoute, lifecycleServices } from "#test/app-host/options.ts";
import { host } from "#test/app-host/story.ts";

host.it("a host without migrations provides neither SQL nor a live server", [lifecycleServices], function* ({ provided }) {
	yield* outcomes([
		["live server", () => provided(LiveServer), "missing"],
		["SQL client", () => provided(SqlClient.SqlClient), "missing"],
	]);
});

host.it("an application route's typed InternalServerError answers HTTP 500", [failedRoute], function* ({ request }) {
	expect(yield* request("/failed")).toMatchObject({ status: HttpStatus.fromLiteral("InternalServerError") });
});
