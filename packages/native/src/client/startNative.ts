import { Effect, Exit, Layer, Scope } from "effect";
import type { SessionCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { followResume } from "#client/followResume.ts";
import { nameAppHost } from "#client/nameAppHost.ts";
import { openLogin } from "#client/openLogin.ts";
import { openShell } from "#client/openShell.ts";
import type { PhonePart, PhoneParts, PhoneShell } from "#client/PhonePart.ts";
import { phoneFiles } from "#client/phoneFiles.ts";
import { sessionCredential } from "#client/sessionCredential.ts";
import type { DeclaredApp } from "#DeclaredApp.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";

export interface InstalledApp {
	readonly credential: Layer.Layer<SessionCredential>;
}

const connect = Effect.fnUntraced(function* (app: NativeApp) {
	const shell = yield* openShell(app);
	const login = yield* sessionCredential(app);
	yield* openLogin(login);
	const credential = yield* nameAppHost(app.origin, login);
	yield* followResume(shell.onResume);
	return { credential, shell };
});

const FIRST_LIMIT = "3 seconds";

function runFirst(app: NativeApp, { first, name }: PhonePart<PartName>) {
	return first === undefined
		? Effect.void
		: first(app).pipe(
				Effect.timeout(FIRST_LIMIT),
				Effect.catchCause((cause) => Effect.logWarning(`The app starts without what its ${name} part does first`, cause)),
			);
}

// The app works without its optional parts, so one that refuses to start or stays silent neither fails nor holds up the start.
function startPart(app: NativeApp, shell: PhoneShell, { name, start }: PhonePart<PartName>) {
	return start(app, shell).pipe(
		Effect.catchCause((cause) => Effect.logWarning(`The app runs without its ${name} part`, cause)),
		Effect.forkScoped({ startImmediately: true }),
	);
}

function withFiles<A>(rendered: A): A;
function withFiles(rendered: unknown) {
	return Layer.isLayer(rendered) ? Layer.provide(rendered, phoneFiles) : rendered;
}

// Starts the installed app and renders it. Everything it attaches to the phone and the page lasts as long as the scope, and a start that
// fails leaves nothing attached, so the app may start again in the same scope.
export const startNative = Effect.fn("Native.startNative")(function* <A, TPart extends PartName = never>(
	app: DeclaredApp<TPart>,
	render: (installed: InstalledApp) => A,
	...parts: PhoneParts<TPart>
) {
	const chosen = parts.flatMap((named) => Object.values<PhonePart<PartName>>(named));
	yield* Effect.forEach(chosen, (part) => runFirst(app, part), { discard: true });
	const started = yield* Scope.fork(yield* Effect.scope);
	return yield* connect(app).pipe(
		Effect.tap(({ shell }) => Effect.forEach(chosen, (part) => startPart(app, shell, part), { discard: true })),
		Effect.map(({ credential }) => withFiles(render({ credential }))),
		Scope.provide(started),
		Effect.onError((cause) => Scope.close(started, Exit.failCause(cause))),
	);
});
