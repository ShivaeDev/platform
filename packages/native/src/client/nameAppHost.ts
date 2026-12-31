import { Effect, Layer } from "effect";
import { nameHost } from "@shivaedev/contract/namedHost.ts";
import { SessionCredential, storedCredential } from "@shivaedev/identity/client/SessionCredential.ts";

// Error reports reuse a host's credential for as long as it has the same name, so each login that is saved or cleared names the host again.
export const nameAppHost = Effect.fn("Native.nameAppHost")(function* (origin: string, credential: Layer.Layer<SessionCredential>) {
	const login = yield* Effect.provide(SessionCredential, credential);
	const bearerToken = Effect.provide(storedCredential, credential);
	let release: (() => void) | undefined = nameHost({ bearerToken, origin });
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			release?.();
			release = undefined;
		}),
	);
	const nameAgain = Effect.sync(() => {
		if (release !== undefined) {
			const previous = release;
			release = nameHost({ bearerToken, origin });
			previous();
		}
	});
	return Layer.succeed(SessionCredential, {
		...login,
		clear: Effect.andThen(login.clear, nameAgain),
		write: (value) => Effect.andThen(login.write(value), nameAgain),
	});
});
