import { Effect, Layer } from "effect";
import { SessionCredential, SessionCredentialUnavailable } from "@shivaedev/identity/client/SessionCredential.ts";
import { secureValue } from "#client/adapters/phoneCalls.ts";
import type { NativeApp } from "#NativeApp.ts";

const unavailable = Effect.mapError((cause: unknown) => new SessionCredentialUnavailable({ cause }));

// The key names the host, so an app built for another one never sends it this host's login.
export const sessionCredential = Effect.fn("Native.sessionCredential")(function* ({ id, origin }: NativeApp) {
	const { clear, read, write } = yield* secureValue(`${id}.session:${origin}`);
	return Layer.succeed(SessionCredential, {
		clear: unavailable(clear),
		read: unavailable(read),
		write: (value) => unavailable(write(value)),
	});
});
