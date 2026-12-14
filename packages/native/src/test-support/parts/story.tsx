import { RegistryProvider } from "@effect/atom-react";
import { Effect, Exit, Fiber, Scope } from "effect";
import { TestClock } from "effect/testing";
import { createRoot, type Root } from "react-dom/client";
import { withLive } from "@shivaedev/test/withLive.ts";
import { type FakePhone, fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import { type FakeStoreOptions, fakeStore } from "@shivaedev/test-kits/native/adapters/fakeStore.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { fakeHaptics } from "@shivaedev/test-kits/native/fakeHaptics.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { haptics } from "#client/parts/haptics.ts";
import { storeUpdates } from "#client/parts/storeUpdates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { notes } from "#test/notes.ts";
import { NoteScreen } from "#test/parts/NoteScreen.tsx";

const plainApp = defineNativeApp(notes.app);
const fullApp = defineNativeApp({ ...notes.app, parts: { haptics: true, storeUpdates: true } });

interface Running {
	readonly container: HTMLElement;
	readonly root: Root;
	readonly scope: Scope.Closeable;
}

interface PartsStory {
	readonly haptics: ReturnType<typeof fakeHaptics>;
	phone?: FakePhone;
	running?: Running | undefined;
	store: ReturnType<typeof fakeStore>;
	withParts: boolean;
}

function phoneOf({ phone }: PartsStory) {
	if (phone === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return phone;
}

function runningOf({ running }: PartsStory) {
	if (running === undefined) {
		throw new Error("The screen is not open; give the story an installed or web trait");
	}
	return running;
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

// Only the deadline runs on live time, and the app itself on the story's clock.
const inTime = Effect.fnUntraced(function* <A, E, R>(step: Effect.Effect<A, E, R>) {
	const running = yield* Effect.forkChild(step);
	return yield* withLive(Effect.timeout(Fiber.join(running), "3 seconds"));
}, Effect.orDie);

const open = Effect.fnUntraced(function* (story: PartsStory) {
	const container = document.createElement("div");
	document.body.append(container);
	const scope = yield* Scope.make();
	function render() {
		return showScreen(container);
	}
	const started = story.withParts ? startNative(fullApp, render, { haptics, storeUpdates }) : startNative(plainApp, render);
	const root = yield* inTime(act(started.pipe(Effect.provide(phoneOf(story).layer), Scope.provide(scope))));
	story.running = { container, root, scope };
});

const close = Effect.fnUntraced(function* (story: PartsStory) {
	if (story.running === undefined) {
		return;
	}
	const { container, root, scope } = story.running;
	story.running = undefined;
	yield* act(Effect.sync(() => root.unmount()));
	yield* inTime(Scope.close(scope, Exit.void));
	container.remove();
});

function driver(story: PartsStory, tell: (line: string) => void) {
	return screenDriver({ act: reactAct, pending: () => false, root: runningOf(story).container, tell });
}

export const phoneParts = storyKit({
	create: (): PartsStory => ({ haptics: fakeHaptics(), store: fakeStore({ app: notes.app }), withParts: true }),
	inspect: ({ running, store }) => ({ html: running?.container.innerHTML, page: store.page() }),
	name: "optional parts of the notes app",
	stages: ["screen"],
	verbs: (engine, story) => {
		const settles = Effect.suspend(() => driver(engine, story.tell).settle());
		function happens(line: string, action: () => Effect.Effect<void>) {
			return () => {
				story.tell(line);
				return act(Effect.suspend(action)).pipe(Effect.andThen(settles));
			};
		}
		return {
			appStops: happens("the app stops while its screen is still open", () => Scope.close(runningOf(engine).scope, Exit.void)),
			click: (name: string) => driver(engine, story.tell).click({ name, role: "button" }).pipe(Effect.andThen(settles)),
			closesAndReopens: Effect.fnUntraced(function* () {
				story.tell("the phone ends the app, and the person opens it again");
				yield* close(engine);
				yield* phoneOf(engine).closesAndReopens();
				yield* open(engine);
				yield* settles;
			}),
			comesOnline: happens("the phone has its connection again", () => engine.store.goesOffline(false)),
			downloadFails: happens("the store's download fails", () => engine.store.failsDownload()),
			downloadFinishes: happens("the store's download finishes", () => engine.store.finishesDownload()),
			downloads: (share: number) => happens(`${share * 100}% of the download has arrived`, () => engine.store.downloads(share))(),
			goesOffline: happens("the phone loses its connection", () => engine.store.goesOffline(true)),
			hapticsBreak: happens("the phone's haptics stop answering", () => engine.haptics.breaks()),
			offer: () => Effect.sync(() => runningOf(engine).container.querySelector("aside")?.querySelector("p")?.textContent),
			personAccepts: happens("the person accepts the update in Play's dialog", () => engine.store.personAccepts()),
			personDeclines: happens("the person declines the update in Play's dialog", () => engine.store.personDeclines()),
			problem: () => Effect.sync(() => runningOf(engine).container.querySelector('[role="status"]')?.textContent),
			resumes: happens("the person comes back to the app", () => phoneOf(engine).resumes()),
			runningVersion: () => Effect.sync(() => engine.store.runningVersion()),
			saved: () => Effect.sync(() => runningOf(engine).container.querySelector("output")?.textContent),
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

export function installed(
	system: PhoneSystem,
	{ broken, inApp, installedFrom = "store", newerVersion = false }: StoreGiven = {},
	parts: "none" | "both" = "both",
) {
	const version = newerVersion ? "which has a newer version" : "which has no newer version";
	const origin = installedFrom === "store" ? `from its store, ${version}` : `without its store, ${version}`;
	const limits = inApp === false ? " that Play does not download inside the app" : "";
	const plugin = { refuses: ", whose store plugin refuses every call", silent: ", whose store plugin never answers" };
	const fault = broken === undefined ? "" : plugin[broken];
	return phoneParts.trait(
		"screen",
		`${system} runs the notes app with ${parts} of its optional parts, installed ${origin}${limits}${fault}`,
		function* (engine) {
			engine.withParts = parts === "both";
			engine.store = fakeStore({ app: notes.app, broken, installedFrom, newerVersion, ...(inApp === undefined ? {} : { inApp }) });
			engine.phone = yield* fakePhone({ app: notes.app, host: notes.app.origin, parts: [engine.haptics, engine.store], system });
			yield* Effect.addFinalizer(() => close(engine));
			yield* open(engine);
			yield* driver(engine, () => undefined).settle();
		},
	);
}

export function onTheWeb() {
	return phoneParts.trait("screen", "a browser shows the same screen of the notes app", function* (engine) {
		const container = document.createElement("div");
		document.body.append(container);
		const scope = yield* Scope.make();
		engine.running = { container, root: yield* act(Effect.sync(() => showScreen(container))), scope };
		yield* Effect.addFinalizer(() => close(engine));
	});
}
