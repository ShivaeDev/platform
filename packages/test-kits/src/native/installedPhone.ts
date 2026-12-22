import { Effect, type Scope } from "effect";
import { TestClock } from "effect/testing";
import type { NativeApp } from "@shivaedev/native/NativeApp.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { type ScreenDriverOptions, screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { type FakePhoneOptions, fakePhone } from "#native/adapters/fakePhone.ts";
import type { FakePart } from "#native/FakePart.ts";
import { type ConnectedStart, phonePage, type UnconnectedStart } from "#native/phonePage.ts";

interface ServedUpdates extends FakePart {
	readonly app: NativeApp;
	readonly loadsStartedPage: () => Effect.Effect<void>;
	readonly pending: NonNullable<ScreenDriverOptions["pending"]>;
	readonly restarts: () => readonly string[];
}

interface Installation extends FakePhoneOptions {
	readonly updates?: ServedUpdates | undefined;
}

// The updates part asks its host only once the page has stood for a while.
const PAGE_STANDS = "2 seconds";

const makeInstalledPhone = Effect.fnUntraced(function* <TClient>(options: Installation & (ConnectedStart<TClient> | UnconnectedStart)) {
	const { app, parts = [], updates } = options;
	const fake = yield* fakePhone({ ...options, app: updates?.app ?? app, parts: updates === undefined ? parts : [...parts, updates] });
	const { closesAndReopens, layer, pending, reinstalls, reloadsPage, ...phone } = fake;
	const page = yield* phonePage(options, layer);
	let loaded = 0;
	function restarted() {
		return (updates?.restarts().length ?? 0) > loaded;
	}
	function driver(tell: (line: string) => void) {
		return screenDriver({
			act: reactAct,
			activity: page.activity,
			...(updates === undefined ? {} : { pending: updates.pending }),
			root: document.body,
			sync: page.sync,
			tell,
			transport: pending,
		});
	}
	const settles = Effect.suspend(() => driver(() => undefined).settle());

	const starts = Effect.suspend(() => {
		loaded = updates?.restarts().length ?? 0;
		return page.starts();
	});
	const loadsAgain = Effect.fnUntraced(function* () {
		yield* page.ends();
		if (updates !== undefined && restarted()) {
			yield* updates.loadsStartedPage();
		}
		yield* reloadsPage();
	});
	const opens = Effect.fnUntraced(function* () {
		yield* starts;
		if (restarted()) {
			yield* loadsAgain();
			yield* starts;
		}
		yield* settles;
		if (updates !== undefined) {
			yield* act(TestClock.adjust(PAGE_STANDS));
			yield* settles;
		}
	});

	return {
		...phone,
		closes: page.ends,
		closesAndReopens: Effect.fnUntraced(function* (link?: string) {
			yield* act(phone.goesToBackground());
			yield* page.ends();
			yield* closesAndReopens(link);
			yield* Effect.orDie(opens());
		}),
		driver,
		happens: <R>(event: Effect.Effect<void, never, R>) => Effect.andThen(act(event), settles),
		opens,
		reinstalls: Effect.fnUntraced(function* () {
			yield* page.ends();
			yield* reinstalls();
			yield* Effect.orDie(opens());
		}),
		reloadsPage: Effect.fnUntraced(function* () {
			yield* loadsAgain();
			yield* Effect.orDie(opens());
		}),
	};
});

export type InstalledPhone = Effect.Success<ReturnType<typeof makeInstalledPhone>>;

// A phone with the app installed, which is closed until `opens`. `driver` drives whichever page is open and waits for the phone, the client
// and the updates. Without `client` the screens have no connection to wait for.
export function installedPhone<TClient>(options: Installation & ConnectedStart<TClient>): Effect.Effect<InstalledPhone, never, Scope.Scope>;
export function installedPhone(options: Installation & UnconnectedStart): Effect.Effect<InstalledPhone, never, Scope.Scope>;
export function installedPhone<TClient>(options: Installation & (ConnectedStart<TClient> | UnconnectedStart)) {
	return makeInstalledPhone(options);
}
