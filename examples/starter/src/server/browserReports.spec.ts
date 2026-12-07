import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { browserReports } from "#test-support/browserReports.ts";

browserReports.it("the app logs alice's browser report at Error with her user id", [], function* ({ report, recordedReports }) {
	const status = yield* report(true);

	expect(status).toBe(HttpStatus.fromLiteral("Accepted"));
	expect(yield* recordedReports()).toStrictEqual([{ level: "Error", user: "alice" }]);
});

browserReports.it("the app refuses signed-out browser reports without logging them", [], function* ({ report, recordedReports }) {
	const status = yield* report(false);

	expect(status).toBe(HttpStatus.fromLiteral("Unauthorized"));
	expect(yield* recordedReports()).toStrictEqual([]);
});

browserReports.it("the app accepts the page's trace export with 204 while it exports no traces", [], function* ({ exportTraces }) {
	expect(yield* exportTraces()).toBe(HttpStatus.fromLiteral("NoContent"));
});
