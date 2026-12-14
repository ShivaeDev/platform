import { Effect, type Layer, Schedule } from "effect";
import { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { onFirstStart } from "#client/adapters/onFirstStart.ts";
import { startCall } from "#client/adapters/phoneCalls.ts";

// Android refuses every read of a value whose key is gone or broken. Keeping it would fail each start for good, so a login that is refused
// for three seconds is given up, which is longer than a busy key storage needs. A phone that stays silent or reads nothing while it is
// locked keeps its login.
export const openLogin = Effect.fn("Native.openLogin")(function* (login: Layer.Layer<SessionCredential>) {
	const { clear, read } = yield* Effect.provide(SessionCredential, login);
	const readable = read.pipe(
		Effect.asVoid,
		Effect.retry(Schedule.upTo(Schedule.spaced("250 millis"), { duration: "3 seconds" })),
		Effect.catch((cause) =>
			Effect.andThen(Effect.logWarning("The phone can no longer read its stored login, so the app starts signed out", cause), clear),
		),
	);
	yield* Effect.andThen(onFirstStart(clear), readable).pipe(startCall("The phone's secure storage did not answer"));
});
