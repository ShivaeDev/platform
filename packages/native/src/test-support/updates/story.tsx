import { Effect, Layer } from "effect";
import { fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import type { ScriptInstall } from "@shivaedev/test-kits/native/adapters/pageScript.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import type { BrokenPlugin } from "@shivaedev/test-kits/native/brokenCall.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PAGE_HOST } from "#pageHost.ts";
import { openRun } from "#test/screenRun.ts";
import { reportReceiver } from "#test/updates/reportReceiver.ts";
import {
	close,
	driver,
	type Host,
	LOGIN,
	loadsStarted,
	newUpdates,
	open,
	openOf,
	type Publication,
	reload,
	reopen,
	restartCount,
	routeShown,
	runningOf,
	settles,
	showScreen,
	type UpdatesStory,
} from "#test/updates/screen.tsx";

function reportsTo({ requests }: Host): readonly string[] {
	return requests
		.filter(({ method }) => method === "POST")
		.map(({ body }) => {
			const report: { readonly message: string } = JSON.parse(body.toString());
			return report.message;
		});
}

export const pageUpdates = storyKit({
	clock: "test",
	create: (): UpdatesStory => ({ blankPages: new Set(), flickeringPages: new Set(), silent: false, takesReports: true }),
	inspect: ({ host, running, updates: given }) => ({
		holds: given?.holds(),
		html: running?.container.innerHTML,
		reports: host === undefined ? [] : reportsTo(host),
		route: routeShown(),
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
			click: Effect.fnUntraced(function* (name: string) {
				const before = restartCount(engine);
				yield* driver(engine, story.tell).click({ name, role: "button" });
				yield* settles(engine);
				if (restartCount(engine) > before) {
					story.tell("the phone loads the page that it started");
					yield* loadsStarted(engine);
					yield* open(engine);
				}
			}),
			closesAndReopens: (link?: string) => {
				story.tell(`the phone ends the app, and the person opens it again${link === undefined ? "" : ` through the link ${link}`}`);
				return reopen(engine, link);
			},
			damagesDownloads: (damages: boolean) => {
				story.tell(damages ? "downloads arrive damaged from now on" : "downloads arrive whole again");
				return openOf(engine).updates.damagesDownloads(damages);
			},
			goesOffline: (offline: boolean) => {
				story.tell(offline ? "the phone loses its connection" : "the phone has its connection again");
				return openOf(engine).updates.goesOffline(offline);
			},
			goesTo: (route: string) => {
				story.tell(`the person goes to ${route}`);
				return act(Effect.sync(() => window.history.pushState(null, "", route)));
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
			leaves: happens("the person goes to another app", () => openOf(engine).phone.goesToBackground()),
			login: () => Effect.sync(() => openOf(engine).phone.savedLogin()),
			offer: () => Effect.sync(() => runningOf(engine).container.querySelector("aside p")?.textContent),
			pageReloads: () => {
				story.tell("the page loads again");
				return reload(engine);
			},
			pressesBack: Effect.fnUntraced(function* () {
				const { phone } = openOf(engine);
				story.tell("the person presses back");
				yield* act(phone.pressesBack());
				yield* settles(engine);
				return phone.inFront() ? routeShown() : "another app";
			}),
			pressesPageBack: Effect.fnUntraced(function* () {
				story.tell("the person presses the page's own back button, which loads the page again because the entry before is of the page before");
				yield* act(Effect.sync(() => window.history.back()));
				yield* reload(engine);
				return routeShown();
			}),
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
			refusesRestarts: (refuses: boolean) => {
				story.tell(refuses ? "the phone refuses to start another page" : "the phone starts other pages again");
				return openOf(engine).updates.refusesRestarts(refuses);
			},
			restarts: () => Effect.sync(() => openOf(engine).updates.restarts()),
			resumes: happens("the person comes back to the app", () => openOf(engine).phone.resumes()),
			route: () => Effect.sync(routeShown),
			running: () => Effect.sync(() => openOf(engine).updates.running()),
			scriptInstalls: Effect.fnUntraced(function* (name: string, options: ScriptInstall) {
				const seal = options.sealed ? "the seal that the host published" : "a seal of its own";
				const label = typeof options.label === "string" ? options.label : `the version of ${options.label.of}`;
				const then = options.starts === false ? "keeps it for later" : "starts it";
				story.tell(`a script in the page hands the plugin ${name} as ${label}, with ${seal}, and ${then}`);
				const result = yield* act(openOf(engine).updates.pageScriptInstalls(name, options));
				if (result === "installed") {
					story.tell("the phone loads the page that the script started");
					yield* loadsStarted(engine);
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
