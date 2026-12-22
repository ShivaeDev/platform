import { DateTime, Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PLACEHOLDER, STORY_START } from "#test/fixture.ts";
import { push } from "#test/push.ts";
import { providers } from "#test/traits.ts";

const STORY_SECONDS = DateTime.toEpochMillis(STORY_START) / 1000;

const SIGNED_GRANT = {
	assertion: {
		claims: {
			aud: "https://oauth2.googleapis.com/token",
			exp: STORY_SECONDS + 3600,
			iat: STORY_SECONDS,
			iss: "push@notes-example.iam.gserviceaccount.com",
			scope: "https://www.googleapis.com/auth/firebase.messaging",
		},
		header: { alg: "RS256", kid: "google-key-1" },
		verified: true,
	},
	grantType: "urn:ietf:params:oauth:grant-type:jwt-bearer",
};

push.it(
	"an Android phone's message reaches FCM HTTP v1 as a high-priority data message with the placeholder and a sealed text the phone opens",
	[providers],
	function* ({ deliver, fcmMessages, open, register, registeredToken, send }) {
		yield* register("alice", "alice's tablet", "android");

		yield* send("alice", { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" });
		yield* deliver();

		const [request] = yield* fcmMessages();
		yield* outcomes([
			["request path", () => Effect.succeed(request?.path), "/v1/projects/notes-example/messages:send"],
			[
				"request body",
				() => Effect.succeed(request?.message),
				{
					message: {
						android: { priority: "high" },
						data: { pb: PLACEHOLDER.body, pt: PLACEHOLDER.title, s: expect.any(String) },
						token: yield* registeredToken("alice's tablet"),
					},
				},
			],
			[
				"what the phone opens",
				() => open("alice's tablet", request?.sealed ?? ""),
				{ b: "The fern needs water", r: "/notes/fern", t: "Water the plants" },
			],
		]);
	},
);

push.it(
	"FCM calls carry an access token from one RS256 grant signed by the service account, reused for the next message",
	[providers],
	function* ({ deliver, fcmMessages, oauthGrants, register, send }) {
		yield* register("alice", "alice's tablet", "android");

		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* send("alice", { body: "The cactus needs water", title: "Water the cactus" });
		yield* deliver();

		yield* outcomes([
			["grants", () => oauthGrants(), [SIGNED_GRANT]],
			[
				"authorizations",
				() => Effect.map(fcmMessages(), (requests) => requests.map(({ authorization }) => authorization)),
				["Bearer fcm-access-1", "Bearer fcm-access-1"],
			],
		]);
	},
);

const UNREGISTERED = {
	error: { code: 404, details: [{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "UNREGISTERED" }], status: "NOT_FOUND" },
};
const INVALID_TOKEN = {
	error: {
		code: 400,
		details: [
			{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "INVALID_ARGUMENT" },
			{
				"@type": "type.googleapis.com/google.rpc.BadRequest",
				fieldViolations: [{ description: "Invalid registration token", field: "message.token" }],
			},
		],
		message: "The registration token is not a valid FCM registration token",
		status: "INVALID_ARGUMENT",
	},
};
const INVALID_DATA = {
	error: {
		code: 400,
		details: [{ "@type": "type.googleapis.com/google.rpc.BadRequest", fieldViolations: [{ description: "Invalid data", field: "message.data" }] }],
		status: "INVALID_ARGUMENT",
	},
};

for (const { answer, body, status } of [
	{ answer: "404 UNREGISTERED", body: UNREGISTERED, status: 404 },
	{ answer: "400 INVALID_ARGUMENT naming the token", body: INVALID_TOKEN, status: 400 },
]) {
	push.it(
		`FCM answering ${answer} forgets the phone, so alice's next message goes to no phone`,
		[providers],
		function* ({ deliver, fcmAnswersNext, register, send }) {
			yield* register("alice", "alice's tablet", "android");
			yield* fcmAnswersNext(status, body);
			yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

			yield* deliver();

			expect(yield* send("alice", { body: "Bring the ladder", title: "Fix the shelf" })).toStrictEqual({ devices: 0 });
		},
	);
}

for (const { answer, body } of [
	{ answer: "404 without UNREGISTERED", body: { error: { code: 404, message: "Requested entity was not found.", status: "NOT_FOUND" } } },
	{ answer: "400 INVALID_ARGUMENT about the message", body: INVALID_DATA },
]) {
	push.it(
		`FCM answering ${answer} fails its delivery for good and keeps the phone`,
		[providers],
		function* ({ deliver, failedDeliveries, fcmAnswersNext, register, send }) {
			yield* register("alice", "alice's tablet", "android");
			yield* fcmAnswersNext(body.error.code, body);
			yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

			yield* deliver();

			yield* outcomes([
				["failed deliveries", () => failedDeliveries(), [`FCM refused the notification: ${body.error.code} ${body.error.status}`]],
				["phones reached by the next message", () => send("alice", { body: "Bring the ladder", title: "Fix the shelf" }), { devices: 1 }],
			]);
		},
	);
}

for (const status of [429, 503]) {
	push.it(
		`FCM answering ${status} with Retry-After defers the delivery until the time it names`,
		[providers],
		function* ({ deliver, fcmAnswersNext, fcmMessages, register, send, timePasses }) {
			yield* register("alice", "alice's tablet", "android");
			yield* fcmAnswersNext(status, { error: { code: status, status: "UNAVAILABLE" } }, { "retry-after": "Wed, 01 Jan 2098 00:05:00 GMT" });
			yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

			yield* deliver();
			yield* timePasses("299 seconds");
			expect((yield* fcmMessages()).map((request) => request.status)).toStrictEqual([status]);

			yield* timePasses("1 second");
			expect((yield* fcmMessages()).map((request) => request.status)).toStrictEqual([status, 200]);
		},
	);
}

push.it(
	"FCM answering 429 without Retry-After defers the delivery by a minute",
	[providers],
	function* ({ deliver, fcmAnswersNext, fcmMessages, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", "android");
		yield* fcmAnswersNext(429, { error: { code: 429, status: "RESOURCE_EXHAUSTED" } });
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

		yield* deliver();
		yield* timePasses("59 seconds");
		expect((yield* fcmMessages()).map((request) => request.status)).toStrictEqual([429]);

		yield* timePasses("1 second");
		expect((yield* fcmMessages()).map((request) => request.status)).toStrictEqual([429, 200]);
	},
);

push.it(
	"FCM answering 503 keeps the delivery for a retry, which reaches the phone",
	[providers],
	function* ({ deliver, fcmAnswersNext, fcmMessages, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", "android");
		yield* fcmAnswersNext(503, { error: { code: 503, status: "UNAVAILABLE" } });
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");

		const path = "/v1/projects/notes-example/messages:send";
		expect((yield* fcmMessages()).map((request) => request.path)).toStrictEqual([path, path]);
	},
);

push.it(
	"FCM answering 401 fails the attempt, and the retry asks Google for a new access token",
	[providers],
	function* ({ deliver, fcmAnswersNext, fcmMessages, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", "android");
		yield* fcmAnswersNext(401, { error: { code: 401, status: "UNAUTHENTICATED" } });
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");

		expect((yield* fcmMessages()).map(({ authorization }) => authorization)).toStrictEqual(["Bearer fcm-access-1", "Bearer fcm-access-2"]);
	},
);

push.it(
	"FCM answering 403 fails the attempt, and the retry keeps the same access token",
	[providers],
	function* ({ deliver, fcmAnswersNext, fcmMessages, oauthGrants, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", "android");
		yield* fcmAnswersNext(403, { error: { code: 403, status: "PERMISSION_DENIED" } });
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();

		yield* timePasses("1 minute");

		yield* outcomes([
			["grants", () => oauthGrants(), [SIGNED_GRANT]],
			[
				"authorizations",
				() => Effect.map(fcmMessages(), (requests) => requests.map(({ authorization }) => authorization)),
				["Bearer fcm-access-1", "Bearer fcm-access-1"],
			],
		]);
	},
);

push.it(
	"an FCM access token that lives an hour is renewed five minutes before it expires",
	[providers],
	function* ({ deliver, fcmMessages, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", "android");
		yield* send("alice", { body: "The fern needs water", title: "Water the plants" });
		yield* deliver();
		yield* timePasses("50 minutes");
		yield* send("alice", { body: "The cactus needs water", title: "Water the cactus" });
		yield* deliver();

		yield* timePasses("6 minutes");
		yield* send("alice", { body: "The orchid needs water", title: "Water the orchid" });
		yield* deliver();

		expect((yield* fcmMessages()).map(({ authorization }) => authorization)).toStrictEqual([
			"Bearer fcm-access-1",
			"Bearer fcm-access-1",
			"Bearer fcm-access-2",
		]);
	},
);

push.it(
	"a message's lifetime reaches FCM as the time it has left when it is delivered",
	[providers],
	function* ({ deliver, fcmMessages, register, send, timePasses }) {
		yield* register("alice", "alice's tablet", "android");
		yield* send("alice", { body: "The fern needs water", lifetime: "1 hour", title: "Water the plants" });
		yield* timePasses("50 minutes");

		yield* deliver();

		expect((yield* fcmMessages()).map(({ message }) => message)).toStrictEqual([
			{ message: expect.objectContaining({ android: { priority: "high", ttl: "600s" } }) },
		]);
	},
);
