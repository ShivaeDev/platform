import { DateTime } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PLACEHOLDER, STORY_START } from "#test/fixture.ts";
import { googleErrors } from "#test/googleErrors.ts";
import { push } from "#test/push.ts";
import { googleTurnsAway, providers } from "#test/traits.ts";

const STORY_SECONDS = DateTime.toEpochMillis(STORY_START) / 1000;
const FERN = { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" } as const;

function grantAt(iat: number) {
	return {
		assertion: {
			claims: {
				aud: "https://oauth2.googleapis.com/token",
				exp: iat + 3600,
				iat,
				iss: "push@notes-example.iam.gserviceaccount.com",
				scope: "https://www.googleapis.com/auth/firebase.messaging",
			},
			header: { alg: "RS256", kid: "google-key-1" },
			verified: true,
		},
		grantType: "urn:ietf:params:oauth:grant-type:jwt-bearer",
	};
}

push.it(
	"Google gets each message sealed with the lifetime it has left, on an access token renewed five minutes before it ends",
	[providers],
	function* ({ deliver, googleGrants, googleRequests, open, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* register("bob", "bob's phone", { platform: "android" });
		yield* send("alice", { ...FERN, lifetime: "1 hour" });
		yield* timePasses("50 minutes");
		yield* deliver();
		yield* timePasses("54 minutes");
		yield* send("bob", FERN);
		yield* deliver();
		yield* timePasses("1 minute");
		yield* send("bob", FERN);
		yield* deliver();

		const [alices] = yield* googleRequests("alice's tablet");
		const bobs = yield* googleRequests("bob's phone");
		yield* outcomes([
			[
				"alice's message",
				alices,
				{
					authorization: "Bearer fcm-access-1",
					message: {
						android: { priority: "high", ttl: "600s" },
						data: { pb: PLACEHOLDER.body, pt: PLACEHOLDER.title, s: expect.any(String) },
					},
					path: "/v1/projects/notes-example/messages:send",
				},
			],
			["what her phone opens", () => open("alice's tablet", alices?.message.data.s ?? ""), { b: FERN.body, r: FERN.route, t: FERN.title }],
			["a message without a lifetime", bobs[0]?.message.android, expect.not.objectContaining({ ttl: expect.anything() })],
			[
				"six minutes and five minutes before the token ends",
				bobs.map(({ authorization }) => authorization),
				["Bearer fcm-access-1", "Bearer fcm-access-2"],
			],
			["grants", () => googleGrants(), [grantAt(STORY_SECONDS + 50 * 60), grantAt(STORY_SECONDS + 105 * 60)]],
		]);
	},
);

push.it(
	"Google gets a withdrawal at normal priority and without a placeholder, so an app from before withdrawals shows nothing for it",
	[providers],
	function* ({ deliver, googleRequests, register, withdrawsHarvest }) {
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* withdrawsHarvest("alice");
		yield* deliver();

		const requests = yield* googleRequests("alice's tablet");
		expect(requests.map(({ message }) => message)).toStrictEqual([
			{ android: { priority: "normal" }, data: { w: expect.any(String) }, token: expect.any(String) },
		]);
	},
);

const THROTTLED = { body: { error: { status: "RESOURCE_EXHAUSTED" } }, status: 429 };
const UNAVAILABLE = { body: { error: { status: "UNAVAILABLE" } }, status: 503 };
const DENIED = { body: { error: { status: "PERMISSION_DENIED" } }, status: 403 };
const UNTIL_FIVE_PAST = { headers: { "retry-after": "Wed, 01 Jan 2098 00:05:00 GMT" } };
const REFUSED = "retry: FCM refused the server's credentials or settings: ";

push.it(
	"Google's answer decides whether a phone is forgotten, the author is told or the message goes out again",
	[
		providers,
		googleTurnsAway("unregistered", { body: googleErrors.unregistered, status: 404 }),
		googleTurnsAway("invalid token", { body: googleErrors.invalidToken, status: 400 }),
		googleTurnsAway("only 404", { body: { error: { status: "NOT_FOUND" } }, status: 404 }),
		googleTurnsAway("invalid message", { body: googleErrors.invalidData, status: 400 }),
		googleTurnsAway("throttled", THROTTLED),
		googleTurnsAway("unavailable", UNAVAILABLE),
		googleTurnsAway("denied", DENIED),
	],
	function* ({ deliver, deliveryTo, send, stillRegistered }) {
		yield* send("alice", FERN);
		yield* answered(deliver());

		yield* outcomes([
			["unregistered", () => deliveryTo("unregistered"), "completed"],
			["invalid token", () => deliveryTo("invalid token"), "completed"],
			["only 404", () => deliveryTo("only 404"), "failed: FCM refused the notification: 404 NOT_FOUND"],
			["invalid message", () => deliveryTo("invalid message"), "failed: FCM refused the notification: 400 INVALID_ARGUMENT"],
			["throttled", () => deliveryTo("throttled"), "retry: FCM answered 429 RESOURCE_EXHAUSTED"],
			["unavailable", () => deliveryTo("unavailable"), "retry: FCM is unavailable: 503"],
			["denied", () => deliveryTo("denied"), `${REFUSED}403 PERMISSION_DENIED`],
			[
				"phones that alice's next message goes to",
				() => stillRegistered("alice"),
				["only 404", "invalid message", "throttled", "unavailable", "denied"],
			],
		]);
	},
);

push.it(
	"a message that Google turned away goes out again at the time that Google names, or else after a minute",
	[
		providers,
		googleTurnsAway("throttled", THROTTLED),
		googleTurnsAway("denied", DENIED),
		googleTurnsAway("throttled until 00:05", { ...THROTTLED, ...UNTIL_FIVE_PAST }),
		googleTurnsAway("unavailable until 00:05", { ...UNAVAILABLE, ...UNTIL_FIVE_PAST }),
	],
	function* ({ accessTokens, deliver, send, timePasses, timesSent }) {
		yield* send("alice", FERN);
		yield* answered(deliver());

		yield* timePasses("59 seconds");
		yield* outcomes([["a second before the minute ends", () => timesSent("throttled"), 1]]);

		yield* timePasses("1 second");
		yield* outcomes([
			["after a minute", () => timesSent("throttled"), 2],
			["after a minute, on the token that Google denied", () => accessTokens("denied"), ["Bearer fcm-access-1", "Bearer fcm-access-1"]],
		]);

		yield* timePasses("239 seconds");
		yield* outcomes([
			["a second before 00:05, throttled", () => timesSent("throttled until 00:05"), 1],
			["a second before 00:05, unavailable", () => timesSent("unavailable until 00:05"), 1],
		]);

		yield* timePasses("1 second");
		yield* outcomes([
			["at 00:05, throttled", () => timesSent("throttled until 00:05"), 2],
			["at 00:05, unavailable", () => timesSent("unavailable until 00:05"), 2],
		]);
	},
);

push.it(
	"an access token that Google no longer accepts is replaced, as soon as Google grants a new one",
	[providers, googleTurnsAway("signed out", { body: { error: { status: "UNAUTHENTICATED" } }, status: 401 })],
	function* ({ accessTokens, deliver, deliveryTo, googleRefusesTheNextGrant, send, timePasses }) {
		yield* send("alice", FERN);
		yield* answered(deliver());
		yield* outcomes([["signed out", () => deliveryTo("signed out"), `${REFUSED}401 UNAUTHENTICATED`]]);

		yield* googleRefusesTheNextGrant();
		yield* answered(timePasses("1 minute"));
		yield* outcomes([["the new grant is refused", () => deliveryTo("signed out"), `${REFUSED}the OAuth grant answered 400`]]);

		yield* timePasses("1 minute");
		yield* outcomes([["the tokens sent to Google", () => accessTokens("signed out"), ["Bearer fcm-access-1", "Bearer fcm-access-2"]]]);
	},
);
