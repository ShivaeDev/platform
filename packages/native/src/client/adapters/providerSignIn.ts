import { Effect, Schema } from "effect";
import { finishSignIn, type StoredLogin } from "@shivaedev/identity/client/adapters/finishSignIn.ts";
import { SessionCredentialUnavailable } from "@shivaedev/identity/client/SessionCredential.ts";
import { PhoneSignIn } from "@shivaedev/identity/signInOnPhone.ts";
import { launchLink, listen, secureValue } from "#client/adapters/phoneCalls.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import type { NativeApp } from "#NativeApp.ts";

// Everything on the page still belongs to whoever was signed in before. An address that differs only behind its # would load nothing new.
function openAfresh(address: string) {
	return Effect.sync(() => {
		window.history.replaceState(null, "", address);
		window.location.reload();
	});
}

const Waiting = Schema.fromJsonString(PhoneSignIn);

// Android may end the app while its browser is in front, so what the way back needs is in the phone's storage.
export const providerSignIn = Effect.fn("Native.providerSignIn")(function* ({ id, origin }: NativeApp, login: StoredLogin) {
	const { page } = yield* PhonePlugins;
	const waiting = yield* secureValue(`${id}.sign-in:${origin}`);
	const comesBack = Effect.fnUntraced(
		function* (link: string) {
			const stored = yield* waiting.read;
			if (stored === null) {
				return;
			}
			const started = yield* Schema.decodeEffect(Waiting)(stored);
			const next = yield* finishSignIn({ ...started, link, login, origin });
			if (next !== undefined) {
				yield* waiting.clear;
				yield* openAfresh(next);
			}
		},
		Effect.catchCause((cause) => Effect.logWarning("The sign-in at the provider did not come back into the app", cause)),
	);
	const fork = Effect.runForkWith(yield* Effect.context());
	const launch = yield* launchLink;
	if (launch !== undefined) {
		yield* Effect.forkScoped(comesBack(launch));
	}
	yield* listen(({ app }) => app.addListener("appUrlOpen", ({ url }) => fork(comesBack(url))));
	return Effect.fnUntraced(
		function* (started: PhoneSignIn) {
			yield* waiting.write(yield* Schema.encodeEffect(Waiting)(started));
			const { link } = yield* Effect.tryPromise(() => page.openSignIn({ scheme: started.scheme, url: started.url }));
			if (link !== undefined) {
				yield* comesBack(link);
			}
		},
		Effect.mapError((cause) => new SessionCredentialUnavailable({ cause })),
	);
});
