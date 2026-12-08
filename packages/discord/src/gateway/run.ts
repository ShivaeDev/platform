import { Duration, Effect, Pull, Schedule, Schema } from "effect";
import { Socket } from "effect/socket";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordGatewayClosed } from "#errors.ts";
import { GatewayTransport } from "#GatewayTransport.ts";
import { gatewayConnection } from "#gatewayConnection.ts";
import type { GatewayDispatch, GatewaySession } from "#gatewayProtocol.ts";
import { DiscordRest } from "#rest/service.ts";

const MAX_BACKOFF = Duration.minutes(1);
// Each failed reconnect doubles the wait, jittered so bots that lost Discord together do not return in step.
const BACKOFF = Schedule.exponential("1 second").pipe(
	Schedule.jittered,
	Schedule.modifyDelay(({ duration }) => Effect.succeed(Duration.min(duration, MAX_BACKOFF))),
);
const GatewayBot = Schema.Struct({
	sessionStartLimit: Schema.Struct({ remaining: Schema.Number, resetAfter: Schema.Number }).pipe(Schema.encodeKeys({ resetAfter: "reset_after" })),
}).pipe(Schema.encodeKeys({ sessionStartLimit: "session_start_limit" }));

// Discord enforces the session start limit itself, so a failed read must not keep the bot offline.
const awaitSessionStart = Effect.gen(function* () {
	const rest = yield* DiscordRest;
	const { sessionStartLimit } = yield* rest.request("GET", "/gateway/bot").pipe(Effect.flatMap(Schema.decodeUnknownEffect(GatewayBot)));
	if (sessionStartLimit.remaining === 0) {
		yield* Effect.logWarning("Discord session starts are used up; identifying after their reset").pipe(
			Effect.annotateLogs("resetAfterMillis", sessionStartLimit.resetAfter),
		);
		yield* Effect.sleep(Duration.millis(sessionStartLimit.resetAfter));
	}
}).pipe(
	Effect.catch((error) =>
		Effect.logWarning("Discord's session start limit could not be read; identifying anyway").pipe(Effect.annotateLogs("cause", error._tag)),
	),
);

export const run = Effect.fn("DiscordGateway.run")(function* (dispatch: (event: GatewayDispatch) => Effect.Effect<void>) {
	const config = yield* DiscordConfig;
	const transport = yield* GatewayTransport;
	const session: GatewaySession = { established: false, resumeUrl: undefined, sequence: null, sessionId: undefined };
	const connection = Effect.gen(function* () {
		if (session.sessionId === undefined) {
			yield* awaitSessionStart;
		}
		const socket = yield* transport.open(`${session.resumeUrl ?? config.gatewayUrl}/?v=10&encoding=json`);
		return yield* gatewayConnection(session, dispatch).pipe(Effect.provideService(Socket.Socket, socket));
	}).pipe(
		Effect.catchTag("SocketError", (error) => {
			const code = error.reason._tag === "SocketCloseError" ? error.reason.code : undefined;
			if (code === 4004 || (code !== undefined && code >= 4010 && code <= 4014)) {
				return Effect.fail(new DiscordGatewayClosed({ code }));
			}
			if (code === 4007 || code === 4009) {
				session.sessionId = undefined;
				session.resumeUrl = undefined;
				session.sequence = null;
			}
			return Effect.succeed(code);
		}),
	);
	let backoff = yield* Schedule.toStepWithSleep(BACKOFF);
	return yield* Effect.forever(
		Effect.gen(function* () {
			session.established = false;
			const code = yield* connection;
			if (session.established) {
				backoff = yield* Schedule.toStepWithSleep(BACKOFF);
			}
			yield* Effect.logWarning("Discord gateway connection closed; reconnecting").pipe(Effect.annotateLogs("closeCode", code ?? "none"));
			yield* backoff(code).pipe(Pull.catchDone(() => Effect.void));
		}),
	);
});
