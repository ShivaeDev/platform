import { DateTime, Effect } from "effect";
import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PLACEHOLDER, STORY_START } from "#test/fixture.ts";
import { googleErrors } from "#test/googleErrors.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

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

const FIVE_PAST = { "retry-after": "Wed, 01 Jan 2098 00:05:00 GMT" };
const REFUSED = "retry: FCM refused the server's credentials or settings: ";
const GOOGLE_ANSWERS = [
	["404 unregistered", { body: googleErrors.unregistered, status: 404 }, "completed"],
	["400 about the token", { body: googleErrors.invalidToken, status: 400 }, "completed"],
	["404 alone", { body: { error: { status: "NOT_FOUND" } }, status: 404 }, "failed: FCM refused the notification: 404 NOT_FOUND"],
	["400 about the message", { body: googleErrors.invalidData, status: 400 }, "failed: FCM refused the notification: 400 INVALID_ARGUMENT"],
	[
		"429 until 00:05",
		{ body: { error: { status: "RESOURCE_EXHAUSTED" } }, headers: FIVE_PAST, status: 429 },
		"retry: FCM answered 429 RESOURCE_EXHAUSTED",
	],
	["503 until 00:05", { body: { error: { status: "UNAVAILABLE" } }, headers: FIVE_PAST, status: 503 }, "retry: FCM answered 503 UNAVAILABLE"],
	["429 alone", { body: { error: { status: "RESOURCE_EXHAUSTED" } }, status: 429 }, "retry: FCM answered 429 RESOURCE_EXHAUSTED"],
	["503 alone", { body: { error: { status: "UNAVAILABLE" } }, status: 503 }, "retry: FCM is unavailable: 503"],
	["403", { body: { error: { status: "PERMISSION_DENIED" } }, status: 403 }, `${REFUSED}403 PERMISSION_DENIED`],
] as const;

push.it(
	"Google's answer decides whether a phone is forgotten, the author is told, or the message goes out again, and when",
	[providers],
	function* ({ deliver, deliveryTo, googleAnswers, googleRefusesTheNextGrant, googleRequests, register, send, stillRegistered, timePasses }) {
		const waiting = ["429 alone", "429 until 00:05", "503 until 00:05", "503 alone", "403"];
		const attempts = Effect.suspend(() =>
			Effect.forEach(waiting, (phone) => Effect.map(googleRequests(phone), (requests) => [phone, requests.length])),
		).pipe(Effect.map(Object.fromEntries));
		for (const [phone, answer] of GOOGLE_ANSWERS) {
			yield* register("alice", phone, { platform: "android" });
			yield* googleAnswers(phone, answer);
		}
		yield* send("alice", FERN);
		yield* answered(deliver());
		yield* outcomes(GOOGLE_ANSWERS.map(([phone, , delivery]) => [phone, () => deliveryTo(phone), delivery] as const));

		yield* timePasses("59 seconds");
		const withinMinute = yield* attempts;
		yield* timePasses("1 second");
		const afterMinute = yield* attempts;
		yield* timePasses("239 seconds");
		const beforeFivePast = yield* attempts;
		yield* timePasses("1 second");
		const atFivePast = yield* attempts;

		yield* register("bob", "bob's phone", { platform: "android" });
		yield* googleAnswers("bob's phone", { body: { error: { status: "UNAUTHENTICATED" } }, status: 401 });
		yield* send("bob", FERN);
		yield* answered(deliver());
		const signedOut = yield* deliveryTo("bob's phone");
		yield* googleRefusesTheNextGrant();
		yield* answered(timePasses("1 minute"));
		const grantRefused = yield* deliveryTo("bob's phone");
		yield* timePasses("1 minute");

		yield* outcomes([
			["within a minute", withinMinute, { "403": 2, "429 alone": 1, "429 until 00:05": 1, "503 alone": 2, "503 until 00:05": 1 }],
			["after a minute", afterMinute, { "429 alone": 2, "429 until 00:05": 1, "503 until 00:05": 1 }],
			["one second before 00:05", beforeFivePast, { "429 until 00:05": 1, "503 until 00:05": 1 }],
			["at 00:05", atFivePast, { "429 until 00:05": 2, "503 until 00:05": 2 }],
			["phones that alice's next message goes to", () => stillRegistered("alice"), GOOGLE_ANSWERS.slice(2).map(([phone]) => phone)],
			[
				"403, access tokens",
				() => Effect.map(googleRequests("403"), (requests) => requests.map(({ authorization }) => authorization)),
				["Bearer fcm-access-1", "Bearer fcm-access-1"],
			],
			["401", signedOut, `${REFUSED}401 UNAUTHENTICATED`],
			["401, and Google refuses the new grant", grantRefused, `${REFUSED}the OAuth grant answered 400`],
			[
				"401, access tokens",
				() => Effect.map(googleRequests("bob's phone"), (requests) => requests.map(({ authorization }) => authorization)),
				["Bearer fcm-access-1", "Bearer fcm-access-2"],
			],
		]);
	},
);
