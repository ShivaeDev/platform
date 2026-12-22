import { Effect, Option, Schema } from "effect";
import { type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

const Message = Schema.Struct({
	message: Schema.Struct({ android: Schema.Unknown, data: Schema.Record(Schema.String, Schema.String), token: Schema.String }),
});
const decodeMessage = Schema.decodeUnknownOption(Schema.fromJsonString(Message));

// Google's token endpoint and FCM HTTP v1: every grant gives a new numbered access token, and each device token gets the answers the story
// scripted for it.
export const fakeFcm = Effect.fnUntraced(function* () {
	const scripted = new Map<string, FakeHttpReply[]>();
	let granted = 0;
	const service = yield* fakeHttpService({
		routes: {
			grant: {
				method: "POST",
				path: "/token",
				reply: () => {
					granted += 1;
					return { body: { "access_token": `fcm-access-${granted}`, "expires_in": 3600, "token_type": "Bearer" } };
				},
			},
			send: {
				method: "POST",
				path: "/v1/projects/:project/:call",
				reply: ({ body }) => {
					const token = Option.match(decodeMessage(body.toString()), { onNone: () => "", onSome: ({ message }) => message.token });
					return scripted.get(token)?.shift() ?? { body: { name: "projects/notes/messages/1" } };
				},
			},
		},
	});
	yield* routeOutbound({ "fcm.googleapis.com": service.url, "oauth2.googleapis.com": service.url });
	return {
		answers: (token: string, next: readonly FakeHttpReply[]) =>
			Effect.sync(() => {
				scripted.set(token, [...next]);
			}),
		grants: () => Effect.sync(() => service.requests.filter(({ path }) => path === "/token").map(({ body }) => body.toString())),
		refuseNextGrant: () => service.scriptFault("grant", { kind: "status", reply: { body: { error: "invalid_grant" }, status: 400 } }),
		requests: () =>
			Effect.sync(() =>
				service.requests.flatMap(({ body, headers, path }) =>
					Option.match(decodeMessage(body.toString()), {
						onNone: () => [],
						onSome: ({ message }) => [{ authorization: headers.authorization, message, path }],
					}),
				),
			),
	};
});
