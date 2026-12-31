import { Clock, Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { NativeFailed } from "#client/NativeFailed.ts";
import { pageValue } from "#client/pageValue.ts";

export interface ListedKind {
	readonly kind: string;
	readonly label: string;
	readonly quiet: boolean;
	readonly sound?: string;
}

export interface PhoneSettings {
	// Only Android has settings for each kind of news.
	readonly listKinds?: (kinds: readonly ListedKind[]) => Effect.Effect<void, NativeFailed>;
	readonly open: Effect.Effect<void, NativeFailed>;
}

const shown = pageValue<PhoneSettings | undefined>(undefined);

// The phone's own settings for the app's notifications. It is undefined on the web, without the push part and in a store build from before
// it could open them.
export const phoneSettings = shown.atom;

export const openedPhoneSettings = Effect.suspend(() => shown.get()?.open ?? Effect.void);

export const openPhoneSettings = Atom.fn<void>()(() => openedPhoneSettings);

export const offerPhoneSettings = Effect.fnUntraced(function* ({ listKinds, open }: PhoneSettings) {
	const clock = yield* Clock.Clock;
	yield* Effect.acquireRelease(
		Effect.sync(() =>
			shown.set({
				open: Effect.provideService(open, Clock.Clock, clock),
				...(listKinds === undefined ? {} : { listKinds: (kinds) => Effect.provideService(listKinds(kinds), Clock.Clock, clock) }),
			}),
		),
		() => Effect.sync(() => shown.set(undefined)),
	);
});
