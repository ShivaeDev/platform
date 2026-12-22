import { Effect, Fiber, Option, Schema } from "effect";
import { TestClock } from "effect/testing";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection.ts";
import { pushDeliveries } from "#server/pushDeliveries.ts";
import { readJwt } from "#test/providerKeys.ts";
import type { PushEngine } from "#test/pushEngine.ts";

const decodeGrant = Schema.decodeUnknownSync(
	Schema.Struct({ assertion: Schema.String, grantType: Schema.String }).pipe(Schema.encodeKeys({ grantType: "grant_type" })),
);
const sealedOf = Schema.decodeUnknownOption(Schema.Struct({ message: Schema.Struct({ data: Schema.Struct({ s: Schema.String }) }) }));
const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Unknown));

export function providerVerbs<E, R>(engine: PushEngine, tell: (line: string) => void, deliver: Effect.Effect<void, E, R>) {
	const { production, sandbox } = engine.apns;
	return {
		apnsAnswersNext: (status: number, reason?: string) => {
			tell(`APNs will answer ${status}${reason === undefined ? "" : ` ${reason}`}`);
			return production.answerNext(status, reason).pipe(Effect.andThen(sandbox.answerNext(status, reason)));
		},
		apnsClosesNextStream: () => {
			tell("APNs will close the next stream before it answers");
			return production.closeNextUnanswered.pipe(Effect.andThen(sandbox.closeNextUnanswered));
		},
		apnsRequests: (host: "production" | "sandbox" = "production") => engine.apns[host].requests(),
		deliverWhileApnsHangs: () =>
			Effect.gen(function* () {
				tell("the delivery worker runs while the APNs sandbox never answers, until the request times out");
				yield* sandbox.holdNext;
				const delivering = yield* Effect.forkChild(deliver);
				yield* sandbox.nextHeld;
				yield* TestClock.adjust("10 seconds");
				yield* Fiber.join(delivering);
			}),
		fcmAnswersNext: (status: number, body: unknown, headers: Readonly<Record<string, string>> = {}) => {
			tell(`FCM will answer ${status}`);
			return engine.fcm.scriptFault("send", { kind: "status", reply: { body, headers, status } });
		},
		fcmMessages: () =>
			Effect.sync(() =>
				engine.fcm.requests
					.filter(({ path }) => path.startsWith("/v1/projects/"))
					.map(({ body, headers, path }) => {
						const message = decodeJson(body.toString());
						return { authorization: headers.authorization, message, path, sealed: Option.getOrUndefined(sealedOf(message))?.message.data.s };
					}),
			),
		oauthGrants: () =>
			Effect.sync(() =>
				engine.fcm.requests
					.filter(({ path }) => path === "/token")
					.map(({ body }) => {
						const { assertion, grantType } = decodeGrant(Object.fromEntries(new URLSearchParams(body.toString())));
						return { assertion: readJwt(assertion, engine.keys.googlePublicKey), grantType };
					}),
			),
		providerToken: (authorization: string | undefined) =>
			Effect.succeed(readJwt((authorization ?? "").replace(/^bearer /u, ""), engine.keys.apnsPublicKey)),
		// pg-boss schedules a retry by the database's clock, not the story's, so the wait counts from the failed attempt's start.
		retryWaits: () =>
			Effect.gen(function* () {
				const jobs = yield* (yield* PgBossInspection).jobs(pushDeliveries);
				return jobs.flatMap(({ startAfter, startedOn, state }) =>
					state === "retry" && startedOn !== null ? [Math.round((startAfter.getTime() - startedOn.getTime()) / 1000)] : [],
				);
			}).pipe(Effect.provideContext(engine.producer)),
	};
}
