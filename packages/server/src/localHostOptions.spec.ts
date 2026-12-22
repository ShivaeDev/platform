import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { failedRoute } from "#test/app-host/options.ts";
import { host } from "#test/app-host/story.ts";

host.it("an application route's typed InternalServerError answers HTTP 500", [failedRoute], function* ({ request }) {
	expect(yield* request("/failed")).toMatchObject({ status: HttpStatus.fromLiteral("InternalServerError") });
});
