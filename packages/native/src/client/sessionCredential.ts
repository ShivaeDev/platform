import { Effect, Layer } from "effect";
import { SessionCredential, SessionCredentialUnavailable } from "@shivaedev/identity/client/SessionCredential.ts";
import { secureValue } from "#client/adapters/phoneCalls.ts";
import { providerSignIn } from "#client/adapters/providerSignIn.ts";
import type { NativeApp } from "#NativeApp.ts";

const unavailable = Effect.mapError((cause: unknown) => new SessionCredentialUnavailable({ cause }));

// The key names the host, so an app built for another one never sends it this host's login.
export const sessionCredential = Effect.fn("Native.sessionCredential")(function* (app: NativeApp) {
	const { clear, read, write } = yield* secureValue(`${app.id}.session:${app.origin}`);
	const login = { read: unavailable(read), write: (value: string) => unavailable(write(value)) };
	return Layer.succeed(SessionCredential, { ...login, clear: unavailable(clear), openProvider: yield* providerSignIn(app, login) });
});
