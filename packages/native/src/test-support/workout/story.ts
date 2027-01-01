import { Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { BrowserHost } from "effect/ui/html";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { answerHaptics } from "#client/parts/adapters/answerHaptics.ts";
import { WorkoutPage } from "#test/workout/Page.ts";

// The screen of a phone, as the browser gives it to a page: a lock is lost when the page is hidden.
function fakeScreen() {
	const held = new Set<object>();
	const state = { visible: "visible" };
	const wakeLock = {
		request: () => {
			if (state.visible === "hidden") {
				return Promise.reject(new DOMException("The request was refused", "NotAllowedError"));
			}
			const lock = {
				release: () => {
					held.delete(lock);
					return Promise.resolve();
				},
			};
			held.add(lock);
			return Promise.resolve(lock);
		},
	};
	return {
		locks: () => held.size,
		shows: (visible: "hidden" | "visible") => {
			state.visible = visible;
			if (visible === "hidden") {
				held.clear();
			}
			document.dispatchEvent(new Event("visibilitychange"));
		},
		state,
		wakeLock,
	};
}

const settled = Effect.promise(async () => {
	for (let frame = 0; frame < 4; frame += 1) {
		await new Promise(requestAnimationFrame);
	}
});

export const workoutStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		const screen = fakeScreen();
		const browserVibrations: number[] = [];
		yield* Effect.acquireRelease(
			Effect.sync(() => {
				Object.defineProperty(navigator, "wakeLock", { configurable: true, value: screen.wakeLock });
				Object.defineProperty(navigator, "vibrate", { configurable: true, value: (time: number) => browserVibrations.push(time) });
				Object.defineProperty(document, "visibilityState", { configurable: true, get: () => screen.state.visible });
			}),
			() =>
				Effect.sync(() => {
					Reflect.deleteProperty(navigator, "wakeLock");
					Reflect.deleteProperty(navigator, "vibrate");
					Reflect.deleteProperty(document, "visibilityState");
				}),
		);
		yield* Layer.build(Layer.provide(BrowserHost.mount(WorkoutPage, {}, root), AtomRegistry.layer));
		yield* settled;
		return { browserVibrations, haptics: fakeHaptics(), root, screen };
	},
	inspect: ({ root }) => pageState(root),
	name: "workout",
	stages: ["runs in"],
	verbs: ({ browserVibrations, haptics, root, screen }, { tell }) => {
		const driver = screenDriver({ pending: () => false, root, tell });
		return {
			browserVibrations: () => [...browserVibrations],
			presses: (name: string) => Effect.andThen(driver.click({ name, role: "button" }), settled),
			rests: () => Effect.andThen(TestClock.adjust("90 seconds"), settled),
			screenStaysOn: () => screen.locks() > 0,
			shows: (visible: "hidden" | "visible") =>
				Effect.andThen(
					Effect.sync(() => screen.shows(visible)),
					settled,
				),
			taps: () => haptics.taps(),
			vibrations: () => haptics.vibrations(),
		};
	},
});

export const installedApp = workoutStory.trait("runs in", "an installed app with haptics", ({ haptics }) =>
	Effect.provide(answerHaptics, haptics.layer()),
);
