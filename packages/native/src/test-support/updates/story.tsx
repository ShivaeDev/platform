import { Effect } from "effect";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import type { BrokenPlugin } from "@shivaedev/test-kits/native/brokenCall.ts";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { PAGE_HOST } from "#pageHost.ts";
import { NoteScreen } from "#test/updates/NoteScreen.tsx";
import { removals } from "#test/updates/removals.ts";
import { reportReceiver } from "#test/updates/reportReceiver.ts";
import {
	driver,
	type Host,
	install,
	newUpdates,
	openOf,
	type Publication,
	restartCount,
	routeShown,
	settles,
	type UpdatesStory,
	waitsForUpdater,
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
	create: () =>
		Effect.map(
			removals,
			(made): UpdatesStory => ({ blankPages: new Set(), flickeringPages: new Set(), removals: made, silent: false, takesReports: true }),
		),
	inspect: ({ host, updates: given }) => ({
		holds: given?.holds(),
		html: document.body.innerHTML,
		reports: host === undefined ? [] : reportsTo(host),
		route: routeShown(),
	}),
	name: "updates of the installed notes app",
	stages: ["build", "screen"],
	verbs: (engine, story) => {
		function happens(line: string, action: () => Effect.Effect<void>) {
			return () => {
				story.tell(line);
				return openOf(engine).phone.happens(action());
			};
		}
		function reloads() {
			return waitsForUpdater(engine, openOf(engine).phone.reloadsPage());
		}
		return {
			canRestart: () => Effect.sync(() => document.querySelector("[data-notice=success] button:not(:disabled)")?.textContent === "Restart"),
			click: Effect.fnUntraced(function* (name: string) {
				const before = restartCount(engine);
				yield* driver(engine, story.tell).click({ name, role: "button" });
				yield* settles(engine);
				if (restartCount(engine) > before) {
					story.tell("the phone loads the page that it started");
					yield* reloads();
				}
			}),
			closesAndReopens: (link?: string) => {
				story.tell(`the phone ends the app, and the person opens it again${link === undefined ? "" : ` through the link ${link}`}`);
				return waitsForUpdater(engine, openOf(engine).phone.closesAndReopens(link));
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
			leftFor: () => Effect.sync(() => openOf(engine).updates.leftFor()),
			login: () => Effect.sync(() => openOf(engine).phone.savedLogin()),
			offer: () => Effect.sync(() => document.querySelector("[data-notice=success] p")?.textContent),
			pageReloads: () => {
				story.tell("the page loads again");
				return reloads();
			},
			pressesBack: Effect.fnUntraced(function* () {
				const { phone } = openOf(engine);
				story.tell("the person presses back");
				yield* phone.happens(phone.pressesBack());
				return phone.inFront() ? routeShown() : "another app";
			}),
			pressesPageBack: Effect.fnUntraced(function* () {
				const { history } = yield* Effect.provide(PhonePlugins, openOf(engine).phone.layer);
				if (!history.canGoBack()) {
					story.tell("the person presses the page's own back button on the first screen, where it does nothing");
					return routeShown();
				}
				story.tell("the person presses the page's own back button, which loads the page again because the entry before is of the page before");
				yield* act(Effect.sync(() => window.history.back()));
				yield* reloads();
				return routeShown();
			}),
			problem: () => Effect.sync(() => document.querySelector("[data-notice=failure] p")?.textContent),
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
			removesNote: Effect.fnUntraced(function* () {
				const { arrives, delivers } = yield* engine.removals.holdsAnswer;
				yield* driver(engine, story.tell).click({ name: "Remove note", role: "button" });
				yield* arrives;
				yield* settles(engine);
				return { hostAnswers: happens("the host's answer to the removal arrives", () => delivers) };
			}),
			restarts: () => Effect.sync(() => openOf(engine).updates.restarts()),
			resumes: happens("the person comes back to the app", () => openOf(engine).phone.resumes()),
			route: () => Effect.sync(routeShown),
			running: () => Effect.sync(() => openOf(engine).updates.running()),
			storeOpened: () => Effect.sync(() => openOf(engine).updates.storeOpened()),
			tenSecondsPass: Effect.fnUntraced(function* () {
				story.tell("ten seconds pass");
				if (yield* openOf(engine).updates.phoneWaitsForPage()) {
					story.tell("the phone rolls the page back and loads the one before it");
					yield* waitsForUpdater(engine, openOf(engine).phone.closesAndReopens());
				}
			}),
		};
	},
});

interface InstalledOptions {
	readonly broken?: BrokenPlugin;
	readonly build?: number;
	readonly inTestFlight?: boolean;
	readonly system?: PhoneSystem;
}

// The app runs the page it was installed with and has asked its host once, which had no update.
export function installed({ broken, build = 3, inTestFlight = false, system = "Android" }: InstalledOptions = {}) {
	const fault = { refuses: " and whose updater refuses every call", silent: " and whose updater never answers" };
	return pageUpdates.trait(
		"screen",
		`${system} runs build ${build} of the notes app, whose person is signed in${inTestFlight ? " and which is only in TestFlight" : ""}${broken === undefined ? "" : fault[broken]}`,
		function* (engine) {
			engine.silent = broken === "silent";
			yield* install(engine, yield* newUpdates({ broken, build, public: !inTestFlight }), yield* reportReceiver(() => engine.takesReports), system);
		},
	);
}

export function onTheWeb() {
	return pageUpdates.trait("screen", "a browser shows the same screen of the notes app", ({ removals: { watched } }) =>
		Effect.asVoid(render(<NoteScreen client={watched.app} />)),
	);
}

export function developmentBuild() {
	return pageUpdates.trait("build", "the app is a development build for a host on this computer", () =>
		Effect.acquireRelease(
			Effect.sync(() => Object.assign(globalThis, { [PAGE_HOST]: "http://localhost:3000" })),
			() => Effect.sync(() => Reflect.deleteProperty(globalThis, PAGE_HOST)),
		),
	);
}
