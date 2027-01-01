import { Effect, Layer, type Scope, Stream } from "effect";
import { TestClock } from "effect/testing";
import { isLoadingPages } from "@shivaedev/client/ui/loadCode.ts";
import type { NativeApp } from "@shivaedev/native/NativeApp.ts";
import { type ScreenDriverOptions, screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";
import { act, pageAct } from "#adapters/pageAct.ts";
import { type FakePhoneOptions, fakePhone } from "#native/adapters/fakePhone.ts";
import type { FakePart } from "#native/FakePart.ts";
import { type ConnectedStart, type PhoneStart, phonePage } from "#native/phonePage.ts";
import { componentWork } from "#ui/adapters/componentWork.ts";

interface ServedUpdates extends FakePart {
	readonly app: NativeApp;
	readonly loadsStartedPage: () => Effect.Effect<void>;
	readonly pending: NonNullable<ScreenDriverOptions["pending"]>;
	readonly restarts: () => readonly string[];
}

interface Installation extends FakePhoneOptions {
	readonly updates?: ServedUpdates | undefined;
}

const UPDATES_ASK_AFTER = "2 seconds";

// The connection and the phone say when a send is answered. One that asks for a permission stays until the story answers the phone.
const ANSWERED_ELSEWHERE = { changes: Stream.empty, held: Effect.succeed(Number.POSITIVE_INFINITY) };

const makeInstalledPhone = Effect.fnUntraced(function* <TClient>(options: Installation & (ConnectedStart<TClient> | PhoneStart)) {
	const { app, parts = [], updates } = options;
	const fake = yield* fakePhone({ ...options, app: updates?.app ?? app, parts: updates === undefined ? parts : [...parts, updates] });
	const { closesAndReopens, pending, reinstalls, reloadsPage, ...phone } = fake;
	const work = yield* componentWork;
	const page = yield* phonePage(options, Layer.merge(phone.layer, work.services));
	const acts = work.actWith(yield* pageAct);
	const components = work.busyOr(isLoadingPages, ANSWERED_ELSEWHERE);
	const activity: ScreenSignal = Object.assign(Stream.merge(page.activity, components), {
		current: Effect.zipWith(page.activity.current, components.current, (one, other) => ({ pending: one.pending || other.pending })),
	});
	let loaded = 0;
	function restarted() {
		return (updates?.restarts().length ?? 0) > loaded;
	}
	function driver(tell: (line: string) => void) {
		return screenDriver({
			act: acts,
			activity,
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
			yield* act(TestClock.adjust(UPDATES_ASK_AFTER));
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
// and the updates. An app that draws with React hands over its `client`, or there is no connection to wait for.
export function installedPhone<TClient>(options: Installation & ConnectedStart<TClient>): Effect.Effect<InstalledPhone, never, Scope.Scope>;
export function installedPhone(options: Installation & PhoneStart): Effect.Effect<InstalledPhone, never, Scope.Scope>;
export function installedPhone<TClient>(options: Installation & (ConnectedStart<TClient> | PhoneStart)) {
	return makeInstalledPhone(options);
}
