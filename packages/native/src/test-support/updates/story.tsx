import { RegistryProvider } from "@effect/atom-react";
import { Effect, Fiber, Layer } from "effect";
import { TestClock } from "effect/testing";
import { createRoot, type Root } from "react-dom/client";
import { type FakePhone, fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import { fakeUpdates } from "@shivaedev/test-kits/native/adapters/fakeUpdates.ts";
import type { ScriptInstall } from "@shivaedev/test-kits/native/adapters/pageScript.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import type { BrokenPlugin } from "@shivaedev/test-kits/native/brokenCall.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { updates } from "#client/parts/updates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { PAGE_HOST } from "#pageHost.ts";
import { notes } from "#test/notes.ts";
import { closeRun, openRun, type ScreenRun } from "#test/screenRun.ts";
import { DraftScreen } from "#test/updates/DraftScreen.tsx";
import { reportReceiver } from "#test/updates/reportReceiver.ts";

const FIRST_LIMIT = "3 seconds";
const LOGIN = "alice-signed-credential";

const notesApp = defineNativeApp({ ...notes.app, parts: { updates: { ...notes.parts.updates, minimumBuild: { android: 3, ios: 3 } } } });

type Updates = Effect.Success<ReturnType<typeof newUpdates>>;

function newUpdates(build: number, broken?: BrokenPlugin) {
	return fakeUpdates({ app: notesApp, broken, build });
}

type Host = Effect.Success<ReturnType<typeof reportReceiver>>;

type Publication = Parameters<Updates["publishes"]>[1] & { readonly blank?: boolean; readonly flickers?: boolean };

interface UpdatesStory {
	readonly blankPages: Set<string>;
	readonly flickeringPages: Set<string>;
	host?: Host;
	phone?: FakePhone;
	running?: ScreenRun | undefined;
	screen?: Root;
	silent: boolean;
	takesReports: boolean;
	updates?: Updates;
}

function openOf({ host, phone, updates: given }: UpdatesStory) {
	if (host === undefined || phone === undefined || given === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return { host, phone, updates: given };
}

function runningOf({ running }: UpdatesStory) {
	if (running === undefined) {
		throw new Error("The screen is not open; give the story an installed or web trait");
	}
	return running;
}

function showScreen(container: HTMLElement) {
	const root = createRoot(container);
	root.render(
		<RegistryProvider>
			<DraftScreen />
		</RegistryProvider>,
	);
	return root;
}

function driver(story: UpdatesStory, tell: (line: string) => void) {
	const { phone, running, updates: given } = story;
	return screenDriver({
		act: reactAct,
		pending: given?.pending ?? (() => false),
		root: running?.container ?? document.body,
		tell,
		transport: phone?.pending,
	});
}

const settles = Effect.fnUntraced(function* (story: UpdatesStory) {
	yield* driver(story, () => undefined).settle();
});

// The page has stood long enough to count as started, and has asked the host. A flickering page takes back what it drew at once.
const starts = Effect.fnUntraced(function* (story: UpdatesStory) {
	if (story.flickeringPages.has(openOf(story).updates.running())) {
		yield* settles(story);
		yield* act(Effect.sync(() => story.screen?.render(null)));
	}
	for (const second of ["1 second", "1 second", "1 second"] as const) {
		yield* settles(story);
		yield* act(TestClock.adjust(second));
	}
	yield* settles(story);
});

const close = Effect.fnUntraced(function* (story: UpdatesStory) {
	const { running } = story;
	story.running = undefined;
	if (running !== undefined) {
		yield* closeRun(running);
	}
});

const load = Effect.fnUntraced(function* (story: UpdatesStory) {
	const { phone, updates: given } = openOf(story);
	const opening = yield* Effect.forkChild(
		openRun(
			(container) =>
				startNative(
					given.app,
					() => {
						story.screen = story.blankPages.has(given.running()) ? createRoot(container) : showScreen(container);
						return story.screen;
					},
					{ updates },
				),
			phone.layer,
		),
	);
	if (story.silent) {
		yield* untilTimer(FIRST_LIMIT);
		yield* TestClock.adjust(FIRST_LIMIT);
	}
	story.running = yield* Fiber.join(opening);
});

const open = Effect.fnUntraced(function* (story: UpdatesStory) {
	const { phone, updates: given } = openOf(story);
	const before = given.restarts().length;
	yield* load(story);
	if (given.restarts().length > before) {
		yield* close(story);
		yield* phone.reloadsPage();
		yield* load(story);
	}
	yield* starts(story);
});

const reopen = Effect.fnUntraced(function* (story: UpdatesStory) {
	yield* close(story);
	yield* openOf(story).phone.closesAndReopens();
	yield* open(story);
});

function reportsTo({ requests }: Host): readonly string[] {
	return requests.filter(({ method }) => method === "POST").map(({ body }) => JSON.parse(body.toString()).message);
}

export const pageUpdates = storyKit({
	clock: "test",
	create: (): UpdatesStory => ({ blankPages: new Set(), flickeringPages: new Set(), silent: false, takesReports: true }),
	inspect: ({ host, running, updates: given }) => ({
		holds: given?.holds(),
		html: running?.container.innerHTML,
		reports: host === undefined ? [] : reportsTo(host),
	}),
	name: "updates of the installed notes app",
	stages: ["build", "screen"],
	verbs: (engine, story) => {
		function happens<E>(line: string, action: () => Effect.Effect<void, E>) {
			return () => {
				story.tell(line);
				return act(Effect.suspend(action)).pipe(Effect.andThen(settles(engine)));
			};
		}
		return {
			click: (name: string) =>
				driver(engine, story.tell)
					.click({ name, role: "button" })
					.pipe(Effect.andThen(settles(engine))),
			closesAndReopens: () => {
				story.tell("the phone ends the app, and the person opens it again");
				return reopen(engine);
			},
			damagesDownloads: (damages: boolean) => {
				story.tell(damages ? "downloads arrive damaged from now on" : "downloads arrive whole again");
				return openOf(engine).updates.damagesDownloads(damages);
			},
			goesOffline: (offline: boolean) => {
				story.tell(offline ? "the phone loses its connection" : "the phone has its connection again");
				return openOf(engine).updates.goesOffline(offline);
			},
			holds: () => Effect.sync(() => openOf(engine).updates.holds()),
			hostTakesReports: (takes: boolean) => {
				story.tell(takes ? "the host takes error reports again" : "the host refuses error reports");
				return Effect.sync(() => {
					engine.takesReports = takes;
				});
			},
			installsStoreBuild: (build: number, name: string) => {
				story.tell(`the phone installs build ${build}, which holds ${name}`);
				return openOf(engine).updates.installsStoreBuild(build, name);
			},
			login: () => Effect.sync(() => openOf(engine).phone.savedLogin()),
			offer: () => Effect.sync(() => runningOf(engine).container.querySelector("aside p")?.textContent),
			problem: () => Effect.sync(() => runningOf(engine).container.querySelector('[role="status"]')?.textContent),
			publishes: (name: string, options: Publication = {}) => {
				const { blank = false, flickers = false, forged } = options;
				const drawn = [blank ? ", which draws nothing" : "", flickers ? ", which empties what it drew at once" : ""].join("");
				story.tell(`the host publishes ${name}${drawn}${forged === undefined ? "" : `, ${forged}`}`);
				if (blank) {
					engine.blankPages.add(name);
				}
				if (flickers) {
					engine.flickeringPages.add(name);
				}
				return openOf(engine).updates.publishes(name, options);
			},
			received: () =>
				Effect.andThen(
					settles(engine),
					Effect.sync(() => reportsTo(openOf(engine).host)),
				),
			restarts: () => Effect.sync(() => openOf(engine).updates.restarts()),
			resumes: happens("the person comes back to the app", () => openOf(engine).phone.resumes()),
			running: () => Effect.sync(() => openOf(engine).updates.running()),
			scriptInstalls: Effect.fnUntraced(function* (name: string, options: ScriptInstall) {
				const seal = options.sealed ? "the seal that the host published" : "a seal of its own";
				const label = typeof options.label === "string" ? options.label : `the version of ${options.label.of}`;
				const then = options.starts === false ? "keeps it for later" : "starts it";
				story.tell(`a script in the page hands the plugin ${name} as ${label}, with ${seal}, and ${then}`);
				const result = yield* act(openOf(engine).updates.pageScriptInstalls(name, options));
				if (result === "installed") {
					story.tell("the phone loads the page that the script started");
					yield* close(engine);
					yield* openOf(engine).phone.reloadsPage();
					yield* open(engine);
				}
				return result;
			}),
			storeOpened: () => Effect.sync(() => openOf(engine).updates.storeOpened()),
			tenSecondsPass: Effect.fnUntraced(function* () {
				story.tell("ten seconds pass");
				const rolledBack = yield* openOf(engine).updates.phoneWaitsForPage();
				if (rolledBack) {
					story.tell("the phone rolls the page back and loads the one before it");
					yield* reopen(engine);
				}
				return rolledBack;
			}),
			typed: () => Effect.sync(() => runningOf(engine).container.querySelector("input")?.value),
			types: (text: string) =>
				driver(engine, story.tell)
					.enter({ label: "Note" }, text)
					.pipe(Effect.andThen(settles(engine))),
		};
	},
});

interface InstalledOptions {
	readonly broken?: BrokenPlugin;
	readonly build?: number;
	readonly system?: PhoneSystem;
}

// The app runs the page it was installed with and has asked its host once, which had no update.
export function installed({ broken, build = 3, system = "Android" }: InstalledOptions = {}) {
	const fault = { refuses: " and whose updater refuses every call", silent: " and whose updater never answers" };
	return pageUpdates.trait(
		"screen",
		`${system} runs build ${build} of the notes app, whose person is signed in${broken === undefined ? "" : fault[broken]}`,
		function* (engine) {
			engine.silent = broken === "silent";
			engine.updates = yield* newUpdates(build, broken);
			engine.host = yield* reportReceiver(() => engine.takesReports);
			engine.phone = yield* fakePhone({ app: engine.updates.app, host: engine.host.url, login: LOGIN, parts: [engine.updates], system });
			yield* Effect.addFinalizer(() => close(engine));
			yield* open(engine);
		},
	);
}

export function onTheWeb() {
	return pageUpdates.trait("screen", "a browser shows the same screen of the notes app", function* (engine) {
		engine.running = yield* openRun((container) => Effect.sync(() => showScreen(container)), Layer.empty);
		yield* Effect.addFinalizer(() => close(engine));
	});
}

export function developmentBuild() {
	return pageUpdates.trait("build", "the app is a development build for a host on this computer", () =>
		Effect.acquireRelease(
			Effect.sync(() => Object.assign(globalThis, { [PAGE_HOST]: "http://localhost:3000" })),
			() => Effect.sync(() => Reflect.deleteProperty(globalThis, PAGE_HOST)),
		),
	);
}
