import { RegistryProvider } from "@effect/atom-react";
import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { createRoot } from "react-dom/client";
import { type FakeStoreOptions, fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";
import { type InstalledPhone, installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { haptics } from "#client/parts/haptics.ts";
import { storeUpdates } from "#client/parts/storeUpdates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { browserScreen } from "#test/browserScreen.ts";
import { notes } from "#test/notes.ts";
import { NoteScreen } from "#test/parts/NoteScreen.tsx";

const fullApp = defineNativeApp({ ...notes.app, parts: { haptics: true, storeUpdates: true } });

interface PartsStory {
	readonly haptics: ReturnType<typeof fakeHaptics>;
	phone?: InstalledPhone;
	store: ReturnType<typeof fakeStore>;
}

function phoneOf({ phone }: PartsStory) {
	if (phone === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return phone;
}

function showScreen(container: HTMLElement) {
	const root = createRoot(container);
	root.render(
		<RegistryProvider>
			<NoteScreen />
		</RegistryProvider>,
	);
	return root;
}

function driver({ phone }: PartsStory, tell: (line: string) => void) {
	return phone?.driver(tell) ?? browserScreen(tell);
}

export const phoneParts = storyKit({
	create: (): PartsStory => ({ haptics: fakeHaptics(), store: fakeStore({ app: notes.app }) }),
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
			click: (name: string) => driver(engine, story.tell).click({ name, role: "button" }).pipe(Effect.andThen(settles)),
			closesAndReopens: () => {
				story.tell("the phone ends the app, and the person opens it again");
				return phoneOf(engine).closesAndReopens();
			},
			comesOnline: happens("the phone has its connection again", () => engine.store.goesOffline(false)),
			downloadFails: happens("the store's download fails", () => engine.store.failsDownload()),
			downloadFinishes: happens("the store's download finishes", () => engine.store.finishesDownload()),
			downloads: (share: number) => happens(`${share * 100}% of the download has arrived`, () => engine.store.downloads(share))(),
			goesOffline: happens("the phone loses its connection", () => engine.store.goesOffline(true)),
			hapticsBreak: happens("the phone's haptics stop answering", () => engine.haptics.breaks()),
			offer: () => Effect.sync(() => document.querySelector("aside")?.querySelector("p")?.textContent),
			personAccepts: happens("the person accepts the update in Play's dialog", () => engine.store.personAccepts()),
			personDeclines: happens("the person declines the update in Play's dialog", () => engine.store.personDeclines()),
			problem: () => Effect.sync(() => document.querySelector('[role="status"]')?.textContent),
			resumes: happens("the person comes back to the app", () => phoneOf(engine).resumes()),
			runningVersion: () => Effect.sync(() => engine.store.runningVersion()),
			saved: () => Effect.sync(() => document.querySelector("output")?.textContent),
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

type StoreGiven = Omit<FakeStoreOptions, "app">;

export function installed(system: PhoneSystem, { broken, inApp, installedFrom = "store", newerVersion = false }: StoreGiven = {}) {
	const version = newerVersion ? "which has a newer version" : "which has no newer version";
	const origin = installedFrom === "store" ? `from its store, ${version}` : `without its store, ${version}`;
	const limits = inApp === false ? " that Play does not download inside the app" : "";
	const plugin = { refuses: ", whose store plugin refuses every call", silent: ", whose store plugin never answers" };
	const fault = broken === undefined ? "" : plugin[broken];
	return phoneParts.trait(
		"screen",
		`${system} runs the notes app with both of its optional parts, installed ${origin}${limits}${fault}`,
		function* (engine) {
			engine.store = fakeStore({ app: notes.app, broken, installedFrom, newerVersion, ...(inApp === undefined ? {} : { inApp }) });
			engine.phone = yield* installedPhone({
				app: notes.app,
				host: notes.app.origin,
				parts: [engine.haptics, engine.store],
				start: (container) => startNative(fullApp, () => showScreen(container), { haptics, storeUpdates }),
				system,
			});
			yield* engine.phone.opens();
		},
	);
}

export function onTheWeb() {
	return phoneParts.trait("screen", "a browser shows the same screen of the notes app", () => Effect.asVoid(render(<NoteScreen />)));
}
