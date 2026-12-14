import { Effect, Exit, type Layer, Scope } from "effect";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { followResume } from "#client/followResume.ts";
import { nameAppHost } from "#client/nameAppHost.ts";
import { openLogin } from "#client/openLogin.ts";
import { openShell } from "#client/openShell.ts";
import { sessionCredential } from "#client/sessionCredential.ts";
import type { NativeApp } from "#NativeApp.ts";

export interface InstalledApp {
	readonly credential: Layer.Layer<SessionCredential>;
}

const connect = Effect.fnUntraced(function* (app: NativeApp) {
	const { onResume } = yield* openShell(app);
	const login = yield* sessionCredential(app);
	yield* openLogin(login);
	const credential = yield* nameAppHost(app.origin, login);
	yield* followResume(onResume);
	return { credential };
});

// Starts the installed app and renders it. Everything it attaches to the phone and the page lasts as long as the scope, and a start that
// fails leaves nothing attached, so the app may start again in the same scope.
export const startNative = Effect.fn("Native.startNative")(function* <A>(app: NativeApp, render: (installed: InstalledApp) => A) {
	const started = yield* Scope.fork(yield* Effect.scope);
	return yield* connect(app).pipe(
		Effect.map(render),
		Scope.provide(started),
		Effect.onError((cause) => Scope.close(started, Exit.failCause(cause))),
	);
});
