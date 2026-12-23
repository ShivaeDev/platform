import { DateTime, Effect } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PLACEHOLDER, STORY_START } from "#test/fixture.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

const STORY_SECONDS = DateTime.toEpochMillis(STORY_START) / 1000;
const FERN = { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" } as const;

push.it(
	"Apple gets each message sealed on the host of the phone's build, with its own id to collapse on, its lifetime and a provider token that lives 50 minutes",
	[providers],
	function* ({ appleRequests, appleToken, deliver, open, register, send, timePasses }) {
		yield* register("alice", "alice's test build");
		yield* register("bob", "bob's store build", { apns: "production" });
		yield* send("alice", { ...FERN, lifetime: "1 hour" });
		yield* send("bob", { ...FERN, actions: { data: { noteId: "fern" }, set: "usual" } });
		yield* deliver();
		yield* timePasses("50 minutes");
		yield* send("alice", FERN);
		yield* deliver();

		const [alices, later] = yield* appleRequests("alice's test build");
		const [bobs] = yield* appleRequests("bob's store build");
		const opened = yield* open("alice's test build", alices?.sealed ?? "");
		yield* outcomes([
			[
				"alice's message",
				alices,
				{
					body: { aps: { alert: PLACEHOLDER, "mutable-content": 1, sound: "default" }, s: expect.any(String) },
					headers: {
						"apns-collapse-id": opened.i,
						"apns-expiration": `${STORY_SECONDS + 3600}`,
						"apns-priority": "10",
						"apns-push-type": "alert",
						"apns-topic": "com.example.notes",
						"content-type": "application/json",
					},
					host: "sandbox",
				},
			],
			["what her phone opens", opened, { b: FERN.body, r: FERN.route, t: FERN.title }],
			["bob's message lives as long as its answers", bobs, { headers: { "apns-expiration": `${STORY_SECONDS + 7 * 86_400}` }, host: "production" }],
			["a message without a lifetime", later?.headers["apns-expiration"], undefined],
			[
				"provider token",
				() => appleToken(alices?.headers.authorization),
				{ claims: { iat: STORY_SECONDS, iss: "TEAM123456" }, header: { alg: "ES256", kid: "KEY1234567" }, verified: true },
			],
			["the next message's token", bobs?.headers.authorization, alices?.headers.authorization],
			["token after 50 minutes", () => appleToken(later?.headers.authorization), { claims: { iat: STORY_SECONDS + 3000 }, verified: true }],
		]);
	},
);

const UNAVAILABLE = "retry: APNs is unavailable: ";
const REFUSED = "retry: APNs refused the server's credentials or settings: ";
const APPLE_ANSWERS = [
	[410, "Unregistered", "completed"],
	[400, "BadDeviceToken", "failed: APNs refused the notification: 400 BadDeviceToken for topic com.example.notes on the sandbox host"],
	[
		400,
		"DeviceTokenNotForTopic",
		"failed: APNs refused the notification: 400 DeviceTokenNotForTopic for topic com.example.notes on the sandbox host",
	],
	[400, "BadCollapseId", "failed: APNs refused the notification: 400 BadCollapseId"],
	[400, "BadTopic", `${REFUSED}400 BadTopic`],
	[400, "MissingTopic", `${REFUSED}400 MissingTopic`],
	[400, "TopicDisallowed", `${REFUSED}400 TopicDisallowed`],
	[403, "InvalidProviderToken", `${REFUSED}403 InvalidProviderToken`],
	[503, "ServiceUnavailable", `${UNAVAILABLE}503 ServiceUnavailable`],
	[429, "TooManyRequests", "retry: APNs answered 429 TooManyRequests"],
] as const;

push.it(
	"Apple's answer decides whether a phone is forgotten, the author is told, or the message goes out again",
	[providers],
	function* ({ appleAnswers, appleRequests, appleToken, deliver, deliveryTo, register, send, stillRegistered, timePasses }) {
		function attempts(phone: string) {
			return Effect.map(appleRequests(phone), (requests) => requests.length);
		}
		for (const [status, reason] of APPLE_ANSWERS) {
			yield* register("alice", reason);
			yield* appleAnswers(reason, status, reason);
		}
		yield* send("alice", FERN);
		yield* answered(deliver());
		yield* outcomes(APPLE_ANSWERS.map(([, reason, delivery]) => [reason, () => deliveryTo(reason), delivery] as const));

		yield* timePasses("59 seconds");
		const throttled = yield* attempts("TooManyRequests");
		yield* timePasses("1 second");
		yield* register("bob", "ExpiredProviderToken");
		yield* appleAnswers("ExpiredProviderToken", 403, "ExpiredProviderToken");
		yield* send("bob", FERN);
		yield* answered(deliver());
		yield* timePasses("1 minute");

		const [invalid, invalidAgain] = yield* appleRequests("InvalidProviderToken");
		const [, renewed] = yield* appleRequests("ExpiredProviderToken");
		yield* outcomes([
			["phones that alice's next message goes to", () => stillRegistered("alice"), APPLE_ANSWERS.slice(1).map(([, reason]) => reason)],
			["429, attempts within a minute", throttled, 1],
			["429, attempts after a minute", () => attempts("TooManyRequests"), 2],
			["wrong topic, next attempt", () => deliveryTo("BadTopic"), "completed"],
			["503, next attempt", () => deliveryTo("ServiceUnavailable"), "completed"],
			["invalid provider token, next attempt", invalidAgain?.headers.authorization, invalid?.headers.authorization],
			[
				"expired provider token, the next attempt's token is made for it",
				() => appleToken(renewed?.headers.authorization),
				{ claims: { iat: STORY_SECONDS + 120 }, verified: true },
			],
		]);
	},
);

push.it(
	"a connection that Apple closed, left hanging or called idle is replaced before the message goes out again",
	[providers],
	function* ({ appleAnswers, appleClosesTheStream, appleRequests, deliver, deliverWhileAppleHangs, deliveryTo, register, send, timePasses }) {
		function connections(phone: string) {
			return Effect.map(appleRequests(phone), (requests) => requests.map(({ connection }) => connection));
		}
		yield* register("alice", "alice's iPhone");
		yield* register("bob", "bob's iPhone");
		yield* register("carol", "carol's iPhone");

		yield* appleClosesTheStream("alice's iPhone");
		yield* send("alice", FERN);
		yield* answered(deliver());
		const closed = yield* deliveryTo("alice's iPhone");
		yield* timePasses("1 minute");
		yield* send("bob", FERN);
		yield* answered(deliverWhileAppleHangs("bob's iPhone"));
		const hanging = yield* deliveryTo("bob's iPhone");
		yield* timePasses("1 minute");
		yield* appleAnswers("carol's iPhone", 400, "IdleTimeout");
		yield* send("carol", FERN);
		yield* answered(deliver());
		const idle = yield* deliveryTo("carol's iPhone");
		yield* timePasses("1 minute");

		yield* outcomes([
			["stream closed", closed, `${UNAVAILABLE}the connection failed or timed out`],
			["its connections", () => connections("alice's iPhone"), [1, 2]],
			["no answer for ten seconds", hanging, `${UNAVAILABLE}the connection failed or timed out`],
			["its connections", () => connections("bob's iPhone"), [2, 3]],
			["called idle", idle, `${UNAVAILABLE}400 IdleTimeout`],
			["its connections", () => connections("carol's iPhone"), [3, 4]],
		]);
	},
);

push.it(
	"while Apple stays down a message is tried again for about an hour, then fails, and no log line shows the phone's token",
	[providers],
	function* ({ appleAnswers, appleRequests, deliver, deliveryTo, loggedText, register, retryWait, send, timePasses }) {
		yield* register("alice", "alice's iPhone");
		yield* appleAnswers("alice's iPhone", 503, "ServiceUnavailable", 10);
		yield* send("alice", FERN);

		const waits: number[] = [];
		yield* answered(deliver());
		for (let retry = 0; retry < 9; retry += 1) {
			waits.push(...(yield* retryWait()));
			yield* answered(timePasses("15 minutes"));
		}

		const minutes = waits.reduce((sum, wait) => sum + wait, 0) / 60;
		const [first] = yield* appleRequests("alice's iPhone");
		yield* outcomes([
			["the first wait is at least ten seconds", (waits[0] ?? 0) >= 10, true],
			["the last attempt comes 50 to 70 minutes after the first", minutes >= 50 && minutes <= 70, true],
			["delivery", () => deliveryTo("alice's iPhone"), "failed: APNs is unavailable: 503 ServiceUnavailable"],
			["log", () => loggedText(), expect.stringContaining("503 ServiceUnavailable")],
			["log", () => loggedText(), expect.not.stringContaining(first?.token ?? "")],
		]);
	},
);
