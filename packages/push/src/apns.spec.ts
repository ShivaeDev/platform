import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PLACEHOLDER } from "#test/fixture.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

push.it(
	"an iPhone's message reaches APNs as an alert with the placeholder text, the bundle id as topic and a sealed text the phone opens",
	[providers],
	function* ({ apnsRequests, deliver, open, register, send }) {
		yield* register("alice", "alice's iPhone");

		yield* send("alice", { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" });
		yield* deliver();

		const [request] = yield* apnsRequests("sandbox");
		yield* outcomes([
			["request path", () => Effect.succeed(request?.path), expect.stringMatching(/^\/3\/device\/[\da-f]{64}$/u)],
			[
				"request headers",
				() => Effect.succeed(request?.headers),
				{ "apns-priority": "10", "apns-push-type": "alert", "apns-topic": "com.example.notes", authorization: expect.stringMatching(/^bearer /u) },
			],
			[
				"request body",
				() => Effect.succeed(request?.body),
				{ aps: { alert: PLACEHOLDER, "mutable-content": 1, sound: "default" }, s: expect.any(String) },
			],
			[
				"what the phone opens",
				() => open("alice's iPhone", request?.sealed ?? ""),
				{ b: "The fern needs water", r: "/notes/fern", t: "Water the plants" },
			],
		]);
	},
);

push.it(
	"a development build's token goes to the APNs sandbox and a production build's to production",
	[providers],
	function* ({ apnsRequests, deliver, register, send }) {
		yield* register("alice", "alice's test build", "ios", "development");
		yield* register("bob", "bob's store build", "ios", "production");

		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* send("bob", { body: "Bring the ladder", title: "Fix the shelf" });
		yield* deliver();

		yield* outcomes([
			["sandbox notifications", () => Effect.map(apnsRequests("sandbox"), (requests) => requests.length), 1],
			["production notifications", () => Effect.map(apnsRequests("production"), (requests) => requests.length), 1],
		]);
	},
);

push.it("a collapse id reaches APNs as apns-collapse-id", [providers], function* ({ apnsRequests, deliver, register, send }) {
	yield* register("alice", "alice's iPhone");

	yield* send("alice", { body: "The fern needs water", collapseId: "fern", title: "Water the plants" });
	yield* deliver();

	expect((yield* apnsRequests("sandbox"))[0]?.headers["apns-collapse-id"]).toBe("fern");
});

push.it(
	"the provider token is an ES256 JWT from the team's key, reused for later notifications until 50 minutes pass",
	[providers],
	function* ({ apnsRequests, deliver, providerToken, register, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* send("alice", { body: "The cactus needs water", title: "Water the cactus" });
		yield* deliver();

		yield* timePasses("50 minutes");
		yield* send("alice", { body: "The orchid needs water", title: "Water the orchid" });
		yield* deliver();

		const [first, second, third] = (yield* apnsRequests("sandbox")).map(({ headers }) => headers.authorization);
		yield* outcomes([
			[
				"first token",
				() => providerToken(first),
				{ claims: { iat: 0, iss: "TEAM123456" }, header: { alg: "ES256", kid: "KEY1234567" }, verified: true },
			],
			["second notification's token", () => Effect.succeed(second), first],
			["token after 50 minutes", () => providerToken(third), { claims: { iat: 3000, iss: "TEAM123456" }, verified: true }],
		]);
	},
);

for (const { reason, status } of [
	{ reason: "Unregistered", status: 410 },
	{ reason: "BadDeviceToken", status: 400 },
	{ reason: "DeviceTokenNotForTopic", status: 400 },
]) {
	push.it(
		`APNs answering ${status} ${reason} forgets the phone, so alice's next message goes to no phone`,
		[providers],
		function* ({ apnsAnswersNext, deliver, register, send }) {
			yield* register("alice", "alice's iPhone");
			yield* apnsAnswersNext(status, reason);
			yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

			yield* deliver();

			expect(yield* send("alice", { body: "Bring the ladder", title: "Fix the shelf" })).toStrictEqual({ devices: 0 });
		},
	);
}

push.it(
	"APNs answering 503 keeps the delivery for a retry, which reaches the phone",
	[providers],
	function* ({ apnsAnswersNext, apnsRequests, deliver, register, registeredToken, retryNow, send }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsAnswersNext(503, "ServiceUnavailable");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* retryNow();
		yield* deliver();

		const path = `/3/device/${yield* registeredToken("alice's iPhone")}`;
		expect((yield* apnsRequests("sandbox")).map((request) => request.path)).toStrictEqual([path, path]);
	},
);

push.it(
	"APNs refusing an expired provider token fails the attempt, and the retry signs a new token",
	[providers],
	function* ({ apnsAnswersNext, apnsRequests, deliver, recordedFailures, register, retryNow, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsAnswersNext(403, "ExpiredProviderToken");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");
		yield* retryNow();
		yield* deliver();

		const [refused, retried] = (yield* apnsRequests("sandbox")).map(({ headers }) => headers.authorization);
		yield* outcomes([
			[
				"recorded failure",
				() => recordedFailures(),
				[expect.stringContaining("APNs refused the server's credentials or settings: 403 ExpiredProviderToken")],
			],
			["retried with a new token", () => Effect.succeed(retried !== refused && retried !== undefined), true],
		]);
	},
);

push.it(
	"APNs refusing the notification itself fails its delivery for good",
	[providers],
	function* ({ apnsAnswersNext, deliver, failedDeliveries, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* apnsAnswersNext(400, "BadCollapseId");
		yield* send("alice", { body: "The fern needs water", collapseId: "fern", title: "Water the plants" });

		yield* deliver();

		expect(yield* failedDeliveries()).toStrictEqual(["APNs refused the notification: 400 BadCollapseId"]);
	},
);
