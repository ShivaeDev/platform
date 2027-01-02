import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { startClient } from "@shivaedev/react/client/start.ts";
import { type FakeStoreOptions, fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";
import { type InstalledPhone, installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { phoneSteps } from "@shivaedev/test-kits/native/phoneSteps.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { haptics } from "#client/parts/haptics.ts";
import { storeUpdates } from "#client/parts/storeUpdates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { browserScreen } from "#test/browserScreen.ts";
import { notes } from "#test/notes.ts";
import { filesApp } from "#test/parts/filesApp.ts";
import { NoteScreen } from "#test/parts/NoteScreen.tsx";
import { startHost } from "#test/startHost.ts";

const fullApp = defineNativeApp({ ...notes.app, parts: { haptics: true, storeUpdates: true } });

interface PartsStory {
	readonly haptics: ReturnType<typeof fakeHaptics>;
	phone?: InstalledPhone;
	// What the page itself handed to the phone's sheet, as WebKit lets it.
	readonly sharedByPage: string[];
	store: ReturnType<typeof fakeStore>;
}

function driver({ phone }: PartsStory, tell: (line: string) => void) {
	return phone?.driver(tell) ?? browserScreen(tell);
}

export const phoneParts = storyKit({
	create: (): PartsStory => ({ haptics: fakeHaptics(), sharedByPage: [], store: fakeStore({ app: notes.app }) }),
	inspect: ({ store }) => ({ html: document.body.innerHTML, page: store.page() }),
	name: "optional parts of the notes app",
	stages: ["screen"],
	verbs: (engine, story) => {
		const settles = Effect.suspend(() => driver(engine, story.tell).settle());
		function happens(line: string, action: () => Effect.Effect<void>) {
			return () => {
				story.tell(line);
				return phoneOf(engine).happens(action());
			};
		}
		return {
			...phoneSteps(engine, story.tell),
			appCloses: happens("the phone ends the app", () => phoneOf(engine).closes()),
			canShare: () => Effect.sync(() => [...document.querySelectorAll("button")].some(({ textContent }) => textContent === "Share note")),
			click: (name: string) => driver(engine, story.tell).click({ name, role: "button" }).pipe(Effect.andThen(settles)),
			comesOnline: happens("the phone has its connection again", () => engine.store.goesOffline(false)),
			downloadFails: happens("the store's download fails", () => engine.store.failsDownload()),
			downloadFinishes: happens("the store's download finishes", () => engine.store.finishesDownload()),
			goesOffline: happens("the phone loses its connection", () => engine.store.goesOffline(true)),
			hapticsBreak: happens("the phone's haptics stop answering", () => engine.haptics.breaks()),
			offer: () =>
				Effect.sync(() => {
					const [notice] = document.querySelectorAll("[data-notice=success]");
					const button = notice?.querySelector("button");
					return notice && [notice.querySelector("p")?.textContent, button?.disabled ? `${button.textContent} waits` : button?.textContent];
				}),
			personAccepts: happens("the person accepts the update in Play's dialog", () => engine.store.personAccepts()),
			personDeclines: happens("the person declines the update in Play's dialog", () => engine.store.personDeclines()),
			problem: () => Effect.sync(() => document.querySelector("[data-notice=failure] p")?.textContent),
			runningVersion: () => Effect.sync(() => engine.store.runningVersion()),
			saved: () => Effect.sync(() => document.querySelector("output")?.textContent),
			sendsTraces: () =>
				Effect.gen(function* () {
					const registry = yield* Effect.acquireRelease(Effect.sync(AtomRegistry.make), (made) => Effect.sync(() => made.dispose()));
					const used = yield* AtomRegistry.getResult(registry, Atom.runtime(Layer.empty).atom(Effect.tracer));
					return used !== (yield* Effect.tracer);
				}).pipe(Effect.scoped),
			shared: () => Effect.sync(() => [...phoneOf(engine).shared(), ...engine.sharedByPage]),
			shareProblem: () => Effect.sync(() => document.querySelector("[role=alert]")?.textContent),
			storageFills: happens("the phone's storage fills up", () => engine.store.fillsStorage()),
			storeAnswersLate: happens("the store's late answer arrives", () => engine.store.answersLate()),
			storeHoldsNextAnswer: happens("the store takes its time over its next answer", () => engine.store.holdsNextAnswer()),
			storePage: () => Effect.sync(() => engine.store.page()),
			storePublishes: happens("the store publishes a newer version", () => engine.store.publishes()),
			taps: () => Effect.sync(() => engine.haptics.taps()),
			tenSecondsPass: happens("ten seconds pass", () => TestClock.adjust("10 seconds")),
		};
	},
});

interface StoreGiven extends Omit<FakeStoreOptions, "app"> {
	readonly hasShareSheet?: boolean;
}

export function installed(
	system: PhoneSystem,
	{ broken, country = "US", hasShareSheet = true, inApp, installedFrom = "store", newerVersion = false }: StoreGiven = {},
) {
	const version = newerVersion ? "which has a newer version" : "which has no newer version";
	const origin = installedFrom === "store" ? `from its store, ${version}` : `without its store, ${version}`;
	const sold = country === "US" ? "" : `, sold and used only in ${country}`;
	const limits = inApp === false ? " that Play does not download inside the app" : "";
	const plugin = { refuses: ", whose store plugin refuses every call", silent: ", whose store plugin never answers" };
	const fault = broken === undefined ? "" : plugin[broken];
	return phoneParts.trait(
		"screen",
		`${system} runs the notes app with both of its optional parts, installed ${origin}${sold}${limits}${fault}${hasShareSheet ? "" : ", from before the share sheet"}`,
		function* (engine) {
			engine.store = fakeStore({ app: notes.app, broken, country, installedFrom, newerVersion, ...(inApp === undefined ? {} : { inApp }) });
			yield* Effect.acquireRelease(
				Effect.sync(() => Object.defineProperty(navigator, "language", { configurable: true, value: `en-${country}` })),
				() => Effect.sync(() => Reflect.deleteProperty(navigator, "language")),
			);
			engine.phone = yield* installedPhone({
				app: notes.app,
				hasShareSheet,
				host: (yield* startHost(notes.app)).url,
				parts: [engine.haptics, engine.store],
				start: () => startNative(fullApp, () => startClient(<NoteScreen />), { haptics, storeUpdates }),
				system,
			});
			yield* engine.phone.opens();
		},
	);
}

export function installedWithFiles(system: PhoneSystem) {
	return phoneParts.trait("screen", `${system} runs a notes app that hands out its notes as a file`, function* (engine) {
		engine.phone = yield* installedPhone({
			app: notes.app,
			host: (yield* startHost(notes.app)).url,
			start: () => Layer.unwrap(startNative(notes.app, filesApp)),
			system,
		});
		if (system === "iOS") {
			yield* Effect.acquireRelease(
				Effect.sync(() =>
					Object.assign(navigator, {
						share: async ({ files: [file] = [] }: ShareData) => {
							engine.sharedByPage.push(`${file?.name}: ${await file?.text()}`);
						},
					}),
				),
				() => Effect.sync(() => Reflect.deleteProperty(navigator, "share")),
			);
		}
		yield* engine.phone.opens();
	});
}

export function onTheWeb(sheet?: "closes") {
	return phoneParts.trait(
		"screen",
		`a browser shows the same screen of the notes app${sheet === undefined ? "" : ", whose person closes each share sheet"}`,
		() =>
			Effect.gen(function* () {
				if (sheet !== undefined) {
					yield* Effect.acquireRelease(
						Effect.sync(() => Object.assign(navigator, { share: () => Promise.reject(new DOMException("Share canceled", "AbortError")) })),
						() => Effect.sync(() => Reflect.deleteProperty(navigator, "share")),
					);
				}
				yield* render(<NoteScreen />);
			}),
	);
}
