import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

push.it(
	"APNs closing the stream before it answers fails the attempt for a retry, which reaches the phone on a new connection",
	[providers],
	function* ({ apnsClosesNextStream, apnsRequests, deliver, failedDeliveries, recordedFailures, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsClosesNextStream();
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");

		yield* outcomes([
			["recorded failure", () => recordedFailures(), [expect.stringContaining("APNs is unavailable: the connection failed or timed out")]],
			["failed deliveries", () => failedDeliveries(), []],
			["connections", () => Effect.map(apnsRequests("sandbox"), (requests) => requests.map(({ connection }) => connection)), [1, 2]],
		]);
	},
);

push.it(
	"an APNs request that never answers times out, and the retry opens a new connection instead of reusing the stuck one",
	[providers],
	function* ({ apnsRequests, deliverWhileApnsHangs, recordedFailures, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliverWhileApnsHangs();

		yield* timePasses("1 minute");

		yield* outcomes([
			["recorded failure", () => recordedFailures(), [expect.stringContaining("APNs is unavailable: the connection failed or timed out")]],
			["connections", () => Effect.map(apnsRequests("sandbox"), (requests) => requests.map(({ connection }) => connection)), [1, 2]],
		]);
	},
);

push.it(
	"APNs answering 400 IdleTimeout fails the attempt for a retry on a new connection",
	[providers],
	function* ({ apnsAnswersNext, apnsRequests, deliver, failedDeliveries, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsAnswersNext(400, "IdleTimeout");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");

		yield* outcomes([
			["failed deliveries", () => failedDeliveries(), []],
			["connections", () => Effect.map(apnsRequests("sandbox"), (requests) => requests.map(({ connection }) => connection)), [1, 2]],
		]);
	},
);

push.it(
	"APNs answering 503 on every attempt is retried for about an hour, the first retry at least ten seconds later, before the delivery fails",
	[providers],
	function* ({ apnsAnswersNext, deliver, failedDeliveries, register, retryWaits, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		for (let attempt = 0; attempt < 10; attempt += 1) {
			yield* apnsAnswersNext(503, "ServiceUnavailable");
		}
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

		const waits: number[] = [];
		yield* deliver();
		for (let retry = 0; retry < 9; retry += 1) {
			waits.push(...(yield* retryWaits()));
			yield* timePasses("15 minutes");
		}

		const total = waits.reduce((sum, wait) => sum + wait, 0);
		yield* outcomes([
			["first wait in seconds", () => Effect.succeed((waits[0] ?? 0) >= 10), true],
			["minutes between the first attempt and the last", () => Effect.succeed(total >= 50 * 60 && total <= 70 * 60), true],
			["failed deliveries", () => failedDeliveries(), ["APNs is unavailable: 503 ServiceUnavailable"]],
		]);
	},
);

push.it(
	"APNs answering 429 defers the delivery by a minute",
	[providers],
	function* ({ apnsAnswersNext, apnsRequests, deliver, register, registeredToken, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsAnswersNext(429, "TooManyRequests");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

		yield* deliver();
		yield* timePasses("59 seconds");
		const path = `/3/device/${yield* registeredToken("alice's iPhone")}`;
		expect((yield* apnsRequests("sandbox")).map((request) => request.path)).toStrictEqual([path]);

		yield* timePasses("1 second");
		expect((yield* apnsRequests("sandbox")).map((request) => request.path)).toStrictEqual([path, path]);
	},
);

push.it(
	"APNs refusing a provider token as invalid fails the attempt, and the retry keeps the same token",
	[providers],
	function* ({ apnsAnswersNext, apnsRequests, deliver, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsAnswersNext(403, "InvalidProviderToken");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");

		const [refused, retried] = (yield* apnsRequests("sandbox")).map(({ headers }) => headers.authorization);
		expect(retried).toBe(refused);
	},
);
