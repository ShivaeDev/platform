import { Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { type FakePhone, fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import { type FakeTabBarOptions, fakeTabBar } from "@shivaedev/test-kits/native/adapters/fakeTabBar.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { tabBar } from "#client/parts/tabBar.ts";
import { startNative } from "#client/startNative.ts";
import { notes } from "#test/notes.ts";
import { closeRun, openRun, type ScreenRun } from "#test/screenRun.ts";
import { ICONS_LOADED } from "#test/tabbed/iconsLoaded.ts";
import { plainApp, tabbedApp } from "#test/tabbed/nativeApp.ts";
import { fade, safeAreas } from "#test/tabbed/pageStyles.ts";
import { showNotes } from "#test/tabbed/showNotes.tsx";

interface TabsStory {
	fade?: Effect.Success<typeof fade>;
	phone?: FakePhone;
	running?: ScreenRun | undefined;
	tabs: ReturnType<typeof fakeTabBar>;
	withPart: boolean;
}

function phoneOf({ phone }: TabsStory) {
	if (phone === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return phone;
}

function runningOf({ running }: TabsStory) {
	if (running === undefined) {
		throw new Error("The app is not open; give the story an installed or web trait");
	}
	return running;
}

const open = Effect.fnUntraced(function* (story: TabsStory) {
	story.running = yield* openRun((container) => {
		function render() {
			return showNotes(container);
		}
		return story.withPart ? startNative(tabbedApp, render, { tabBar }) : startNative(plainApp, render);
	}, phoneOf(story).layer);
});

const close = Effect.fnUntraced(function* (story: TabsStory) {
	const { running } = story;
	story.running = undefined;
	if (running !== undefined) {
		yield* closeRun(running);
	}
});

function touchField(container: HTMLElement, name: string) {
	const label = [...container.querySelectorAll("label")].find(({ textContent }) => textContent?.trim() === name);
	const field = label?.querySelector("input");
	if (field === null || field === undefined) {
		throw new Error(`The screen has no field ${name}`);
	}
	field.focus();
}

function driver(story: TabsStory, tell: (line: string) => void) {
	return screenDriver({ act: reactAct, pending: () => false, root: runningOf(story).container, tell });
}

export const phoneTabs = storyKit({
	create: (): TabsStory => ({ tabs: fakeTabBar(), withPart: true }),
	inspect: ({ running, tabs }) => ({ bar: tabs.bar(), html: running?.container.innerHTML, seen: tabs.seen() }),
	name: "tabs of the notes app",
	stages: ["app"],
	verbs: (engine, story) => {
		const settles = Effect.suspend(() => driver(engine, story.tell).settle());
		function happens(line: string, action: () => Effect.Effect<void>) {
			return () => {
				story.tell(line);
				return act(Effect.suspend(action)).pipe(Effect.andThen(settles));
			};
		}
		return {
			bar: () => Effect.sync(() => engine.tabs.bar()),
			barAnswersLate: happens("the phone's bar takes the call it held", () => engine.tabs.answersLate()),
			barHoldsNextCall: happens("the phone's bar takes its time over the next call", () => engine.tabs.holdsNextCall()),
			barRecovers: happens("the phone's bar works again", () => engine.tabs.breaks(undefined)),
			barStops: (how: "refuses" | "silent") =>
				happens(`the phone's bar ${how === "silent" ? "answers no call" : "refuses every call"} from now on`, () => engine.tabs.breaks(how))(),
			click: (name: string) => driver(engine, story.tell).click({ name, role: "button" }).pipe(Effect.andThen(settles)),
			closes: () => {
				story.tell("the app ends");
				return close(engine);
			},
			closesKeyboard: happens("the person closes the keyboard and stays in the field", () => phoneOf(engine).closesKeyboard()),
			enter: (label: string, text: string) => driver(engine, story.tell).enter({ label }, text).pipe(Effect.andThen(settles)),
			fadeEnds: happens("the dialog has faded out", () => Effect.sync(() => engine.fade?.ends())),
			fiveSecondsPass: happens("five seconds pass", () => TestClock.adjust("5 seconds")),
			follow: (name: string) => driver(engine, story.tell).click({ name, role: "link" }).pipe(Effect.andThen(settles)),
			halfSecondPasses: happens("half a second passes", () => TestClock.adjust("500 millis")),
			heading: () => Effect.sync(() => runningOf(engine).container.querySelector("h1")?.textContent),
			iconsLoad: happens("the icons have loaded", () => Effect.sync(() => void window.dispatchEvent(new Event(ICONS_LOADED)))),
			lowersWindow: happens("the person makes the app's window lower", () =>
				Effect.sync(() => {
					window.innerHeight -= 300;
					window.dispatchEvent(new Event("resize"));
				}),
			),
			opensKeyboard: (label: string) =>
				happens(`the person touches the field ${label} and the keyboard opens`, () =>
					Effect.andThen(
						Effect.sync(() => touchField(runningOf(engine).container, label)),
						phoneOf(engine).opensKeyboard(),
					),
				)(),
			opensLink: (url: string) => happens(`the link ${url} opens the running app`, () => phoneOf(engine).opensLink(url))(),
			pressesBack: happens("the person presses back", () => phoneOf(engine).pressesBack()),
			resumes: happens("the person comes back to the app", () => phoneOf(engine).resumes()),
			// What safe-area.css makes of the bar: the browser then takes the phone's safe area where that is larger.
			room: () =>
				Effect.sync(() =>
					window
						.getComputedStyle(document.documentElement)
						.getPropertyValue("--safe-bar-bottom")
						.replace(/^max\(env\(safe-area-inset-bottom\), (?<height>\d+)px\)$/u, "at least $<height>px"),
				),
			seen: () => Effect.sync(() => engine.tabs.seen()),
			selected: () => Effect.sync(() => engine.tabs.bar()?.selected),
			switchesTheme: (theme: "dark" | "light") =>
				happens(`the page turns ${theme}`, () => Effect.sync(() => void document.documentElement.classList.toggle("dark", theme === "dark")))(),
			taps: (title: string) => happens(`the person taps the phone's tab ${title}`, () => engine.tabs.taps(title))(),
			turnsPhone: happens("the person turns the phone on its side", () => phoneOf(engine).turns()),
			webTabs: () => Effect.sync(() => [...runningOf(engine).container.querySelectorAll("nav a")].map(({ textContent }) => textContent)),
		};
	},
});

interface Given extends FakeTabBarOptions {
	readonly link?: string;
	readonly part?: "tabBar" | "none";
}

export function installed(system: PhoneSystem, { link, part = "tabBar", ...bar }: Given = {}) {
	const version = bar.iosVersion === undefined ? "" : ` ${bar.iosVersion}`;
	const what = part === "none" ? " without the tabBar part" : "";
	const how = link === undefined ? "" : `, opened by the link ${link}`;
	const fault = { refuses: ", whose plugin for the bar refuses every call", silent: ", whose plugin for the bar never answers" };
	const left = bar.left === undefined ? "" : `, where the bar of a page that loaded again still shows ${bar.left}`;
	return phoneTabs.trait(
		"app",
		`${system}${version} runs the notes app${what}${how}${bar.broken === undefined ? "" : fault[bar.broken]}${left}`,
		function* (engine) {
			engine.withPart = part === "tabBar";
			engine.tabs = fakeTabBar(bar);
			engine.phone = yield* fakePhone({ app: notes.app, host: notes.app.origin, link, parts: [engine.tabs], system });
			engine.fade = yield* fade;
			yield* safeAreas;
			yield* Effect.addFinalizer(() => close(engine));
			yield* open(engine);
			yield* driver(engine, () => undefined).settle();
		},
	);
}

export function onTheWeb() {
	return phoneTabs.trait("app", "a browser shows the notes app", function* (engine) {
		yield* safeAreas;
		engine.running = yield* openRun((container) => Effect.sync(() => showNotes(container)), Layer.empty);
		yield* Effect.addFinalizer(() => close(engine));
		yield* driver(engine, () => undefined).settle();
	});
}
