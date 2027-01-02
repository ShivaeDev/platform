import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { pageRequests } from "#test/pageRequests.ts";

pageRequests.it(
	"the page's fetch resolves against its current address until the page closes",
	[],
	function* ({ close, navigate, outsidePage, requests, restored, send }) {
		yield* navigate();
		yield* send("relative");
		yield* send("URL");
		yield* send("Request");
		yield* close();

		const received = { body: "page payload", header: "page header", method: "POST", path: "/notes/echo?from=page" };
		yield* outcomes([
			["the host's requests", () => requests(), [received, received, received]],
			["the original fetch and location", () => restored(), { fetch: true, location: true }],
			["a relative request outside a page", () => outsidePage(), "relative URL rejected"],
		]);
	},
);

pageRequests.it(
	"settling waits until every page request was answered, dropped or aborted",
	[],
	function* ({ abort, hold, holdAndDrop, requestState, settled, settling, start, startSettling }) {
		const answered = yield* hold("first");
		const dropped = yield* holdAndDrop("second");
		const aborted = yield* hold("third");
		const first = yield* start("/first");
		const second = yield* start("/second");
		const third = yield* start("/third");
		yield* answered.waiting;
		yield* dropped.waiting;
		yield* aborted.waiting;
		yield* startSettling();

		yield* answered.release;
		yield* first.finished;
		yield* dropped.release;
		yield* second.finished;

		yield* outcomes([
			["the page's requests", () => requestState(), "requests pending"],
			["settling", () => settling(), "waiting"],
		]);

		yield* abort(third);

		expect(yield* settled()).toBe("succeeded");
	},
);

pageRequests.it(
	"settling waits for the page's own report and not for the server's request to another origin",
	[],
	function* ({ click, holdProvider, reports, requestState, serverCallsProvider, settle }) {
		const job = yield* holdProvider();
		yield* serverCallsProvider();
		yield* job.waiting;

		yield* click({ name: "Report a failure", role: "button" });
		yield* settle();

		yield* outcomes([
			["the page's requests", () => requestState(), "idle"],
			["the reported errors", () => Effect.map(reports(), (sent) => sent.map(({ body }) => body.message)), ["page action failed"]],
		]);
	},
);
