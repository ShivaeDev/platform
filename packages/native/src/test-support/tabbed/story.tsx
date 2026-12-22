import { Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { createRoot } from "react-dom/client";
import { type FakeTabBarOptions, fakeTabBar } from "@shivaedev/test-kits/native/adapters/fakeTabBar.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { type InstalledPhone, installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { tabBar } from "#client/parts/tabBar.ts";
import { startNative } from "#client/startNative.ts";
import { browserScreen } from "#test/browserScreen.ts";
import { notes } from "#test/notes.ts";
import { tabbedApp } from "#test/tabbed/app.ts";
import { ICONS_LOADED } from "#test/tabbed/iconsLoaded.ts";
import { lengthOf } from "#test/tabbed/lengthOf.ts";
import { notesView } from "#test/tabbed/notesView.tsx";
import { fade, safeAreas, standing } from "#test/tabbed/pageStyles.ts";

interface TabsStory {
	fade?: Effect.Success<typeof fade>;
	phone?: InstalledPhone;
	tabs: ReturnType<typeof fakeTabBar>;
}

function unknown() {
	return Promise.reject(new Error("The generated project does not implement the call"));
}

// The project of an app that has not run sync since the page began to ask for the safe area, to give the tab bar its theme and to have its
// tabs watched, which knows none of these calls.
const olderProject = Layer.effect(
	PhonePlugins,
	Effect.map(PhonePlugins, (plugins) => ({
		...plugins,
		page: { ...plugins.page, safeArea: unknown, tabBarTheme: unknown, watchTabs: unknown },
	})),
);

function phoneOf({ phone }: TabsStory) {
	if (phone === undefined) {
		throw new Error("No phone holds the app; give the story an installed trait");
	}
	return phone;
}

function show(container: HTMLElement) {
	const root = createRoot(container);
	root.render(notesView());
	return root;
}

function fieldOf(name: string) {
	const label = [...document.querySelectorAll("label")].find(({ textContent }) => textContent?.trim() === name);
	const field = label?.querySelector("input");
	if (field === null || field === undefined) {
		throw new Error(`The screen has no field ${name}`);
	}
	return field;
}

function driver({ phone }: TabsStory, tell: (line: string) => void) {
	return phone?.driver(tell) ?? browserScreen(tell);
}

export const phoneTabs = storyKit({
	create: (): TabsStory => ({ tabs: fakeTabBar() }),
	inspect: ({ tabs }) => ({ bar: tabs.bar(), html: document.body.innerHTML, seen: tabs.seen() }),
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
			badges: () =>
				Effect.sync(() => {
					const bar = engine.tabs.bar();
					return bar === undefined ? undefined : { ...bar.badges, tabs: bar.tabs.map(({ badge }) => badge) };
				}),
			bar: () => Effect.sync(() => engine.tabs.bar()),
			barAnswersLate: happens("the phone's bar takes the call it held", () => engine.tabs.answersLate()),
			barHoldsNextCall: happens("the phone's bar takes its time over the next call", () => engine.tabs.holdsNextCall()),
			click: (name: string) => driver(engine, story.tell).click({ name, role: "button" }).pipe(Effect.andThen(settles)),
			closesKeyboard: happens("the person closes the keyboard and stays in the field", () => phoneOf(engine).closesKeyboard()),
			enter: (label: string, text: string) => driver(engine, story.tell).enter({ label }, text).pipe(Effect.andThen(settles)),
			fadeEnds: happens("the dialog has faded out", () => Effect.sync(() => engine.fade?.ends())),
			fiveSecondsPass: happens("five seconds pass", () => TestClock.adjust("5 seconds")),
			follow: (name: string) => driver(engine, story.tell).click({ name, role: "link" }).pipe(Effect.andThen(settles)),
			halfSecondPasses: happens("half a second passes", () => TestClock.adjust("500 millis")),
			heading: () => Effect.sync(() => document.querySelector("h1")?.textContent),
			holdsSafeArea: () => {
				story.tell("the phone takes its time to say its safe area");
				return Effect.asVoid(phoneOf(engine).silences("page"));
			},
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
						Effect.sync(() => fieldOf(label).focus()),
						phoneOf(engine).opensKeyboard(),
					),
				)(),
			opensLink: (url: string) => happens(`the link ${url} opens the running app`, () => phoneOf(engine).opensLink(url))(),
			pressesBack: happens("the person presses back", () => phoneOf(engine).pressesBack()),
			refusals: () => Effect.sync(() => document.querySelector("output")?.textContent),
			resumes: happens("the person comes back to the app", () => phoneOf(engine).resumes()),
			room: () => Effect.sync(() => lengthOf("--safe-bar-bottom", engine.phone?.safeAreaBottom() ?? 0)),
			roomOfDialog: () => Effect.sync(() => lengthOf("--safe-bottom", engine.phone?.safeAreaBottom() ?? 0)),
			seen: () => Effect.sync(() => engine.tabs.seen()),
			selected: () => Effect.sync(() => engine.tabs.bar()?.selected),
			switchesTheme: (theme: "dark" | "light") =>
				happens(`the page turns ${theme}`, () => Effect.sync(() => void document.documentElement.classList.toggle("dark", theme === "dark")))(),
			taps: (title: string) => happens(`the person taps the phone's tab ${title}`, () => engine.tabs.taps(title))(),
			turnsPhone: happens("the person turns the phone", () => phoneOf(engine).turns()),
			typed: (label: string) => Effect.sync(() => fieldOf(label).value),
			webTabs: () => Effect.sync(() => [...document.querySelectorAll("nav a")].map(({ textContent }) => textContent)),
		};
	},
});

interface Given extends FakeTabBarOptions {
	readonly link?: string;
	readonly project?: "older";
}

export function installed(system: PhoneSystem, { link, project, ...bar }: Given = {}) {
	const version = bar.iosVersion === undefined ? "" : ` ${bar.iosVersion}`;
	const how = link === undefined ? "" : `, opened by the link ${link}`;
	const fault = { refuses: ", whose plugin for the bar refuses every call", silent: ", whose plugin for the bar never answers" };
	const generated = project === undefined ? "" : ", from a project generated by an older version";
	const order = bar.reportsTurn === undefined ? "" : `, whose bar reports a turn ${bar.reportsTurn} the page`;
	const left = bar.left === undefined ? "" : `, where the bar of a page that loaded again still shows ${bar.left}`;
	return phoneTabs.trait(
		"app",
		`${system}${version} runs the notes app${how}${bar.broken === undefined ? "" : fault[bar.broken]}${left}${generated}${order}`,
		function* (engine) {
			engine.tabs = fakeTabBar(bar);
			yield* standing;
			engine.phone = yield* installedPhone({
				app: notes.app,
				host: notes.app.origin,
				link,
				parts: [engine.tabs],
				start: (container) => {
					const starting = startNative(tabbedApp, () => show(container), { tabBar });
					return project === undefined ? starting : Effect.provide(starting, olderProject);
				},
				system,
			});
			engine.fade = yield* fade;
			yield* safeAreas;
			yield* engine.phone.opens();
		},
	);
}

export function onTheWeb() {
	return phoneTabs.trait("app", "a browser shows the notes app", function* (engine) {
		yield* safeAreas;
		yield* render(notesView());
		yield* driver(engine, () => undefined).settle();
	});
}
