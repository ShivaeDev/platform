import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { readPage } from "#test/readPage.ts";

readPage.it(
	"every wait for the subscriptions ends once each was answered, refused or closed",
	[],
	function* ({ failSecondPage, openPrivatePage, openSecondPage, socketAddresses, socketUrl, startWaiting, subscriptions }) {
		yield* openPrivatePage();
		yield* openSecondPage();
		const first = yield* startWaiting();
		const second = yield* startWaiting();
		yield* outcomes([
			["the first wait", () => first.state, "waiting"],
			["the second wait", () => second.state, "waiting"],
		]);

		yield* failSecondPage();
		yield* first.finish;
		yield* second.finish;

		expect(subscriptions()).toStrictEqual([
			{ payload: { queries: [{ payload: { id: 1 }, query: "get" }] }, state: "answered", tag: "page.$changes" },
			{ payload: { queries: [{ payload: { id: 3 }, query: "get" }] }, refusalTag: "QueryReadDenied", state: "refused", tag: "page.$changes" },
			{ payload: { queries: [{ payload: { id: 2 }, query: "second" }] }, state: "closed", tag: "page.$changes" },
		]);
		expect(socketAddresses()).toStrictEqual([socketUrl()]);
	},
);
