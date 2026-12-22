import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { readPage } from "#test/readPage.ts";
import { subscriptionClients } from "#test/subscriptionClients.ts";

readPage.it(
	"counts the page's one subscription and hands each pushed value to every watcher without another read",
	[],
	function* ({ hints, nextResult, readCount, reads, socketAddresses, socketUrl, text, watchHints, write, writeHere }) {
		const first = yield* watchHints();
		const second = yield* watchHints();

		yield* writeHere(2, "Unrelated page");
		yield* write(1, "Revised page");
		yield* nextResult();

		const pushed = { _tag: "Result", query: "get", queryIndex: 0, value: "Revised page" } as const;
		yield* outcomes([
			["the first watcher", () => first.next, pushed],
			["the second watcher", () => second.next, pushed],
			["the hints so far", () => hints(), [{ ...pushed, value: "First page" }, pushed]],
			["the page", () => text(), "Revised page"],
			["the reads", () => reads(), [{ kind: "subscription", payload: { queries: [{ payload: { id: 1 }, query: "get" }] }, tag: "page.$changes" }]],
			["the read count", () => readCount(), 1],
			["the sockets", () => socketAddresses(), [socketUrl()]],
		]);
	},
);

readPage.it(
	"every wait for the subscriptions ends once each was answered, refused or closed",
	[],
	function* ({ failSecondPage, openPrivatePage, openSecondPage, readout, startWaiting }) {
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

		expect(yield* readout.subscriptions).toStrictEqual([
			{ payload: { queries: [{ payload: { id: 1 }, query: "get" }] }, state: "answered", tag: "page.$changes" },
			{ payload: { queries: [{ payload: { id: 3 }, query: "get" }] }, refusalTag: "QueryReadDenied", state: "refused", tag: "page.$changes" },
			{ payload: { queries: [{ payload: { id: 2 }, query: "second" }] }, state: "closed", tag: "page.$changes" },
		]);
	},
);

readPage.it("a dropped socket closes the subscription that waits on it", [], function* ({ disconnect, openSecondPage, readout, startWaiting }) {
	yield* openSecondPage();
	const wait = yield* startWaiting();

	yield* disconnect();
	yield* wait.finish;

	expect(yield* readout.subscriptionStates).toStrictEqual(["answered", "closed"]);
});

subscriptionClients.it(
	"a client that leaves closes its own subscription, and the wait goes on until the server ends the other one",
	[],
	function* ({ closeClient, endsSubscriptions, openClient, startWaiting, states }) {
		yield* openClient("alice");
		yield* openClient("bob");
		const wait = yield* startWaiting();

		yield* closeClient("alice");

		yield* outcomes([
			["the subscriptions", () => states(), ["closed", "open"]],
			["the wait", () => wait.state, "waiting"],
		]);

		yield* endsSubscriptions();
		yield* wait.finish;

		expect(yield* states()).toStrictEqual(["closed", "closed"]);
	},
);

readPage.it(
	"signing in and out each opens a socket that the same readout counts",
	[],
	function* ({ readout, signIn, signOut, socketUrl, waitForSubscriptions }) {
		yield* signIn();
		yield* waitForSubscriptions;
		yield* signOut();
		yield* waitForSubscriptions;

		yield* outcomes([
			["the read count", () => readout.readCount, 3],
			["the sockets", () => readout.sockets, [socketUrl(), socketUrl(), socketUrl()]],
		]);
	},
);
