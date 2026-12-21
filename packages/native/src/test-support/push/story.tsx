import { RegistryProvider } from "@effect/atom-react";
import { Effect, Layer } from "effect";
import { createRoot } from "react-dom/client";
import { type FakePhone, fakePhone } from "@shivaedev/test-kits/native/adapters/fakePhone.ts";
import { type FakePushOptions, fakePush } from "@shivaedev/test-kits/native/adapters/fakePush.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { act } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { push } from "#client/parts/push.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { pushLink } from "#pushLink.ts";
import { notes } from "#test/notes.ts";
import { PushScreen } from "#test/push/Screen.tsx";
import { closeRun, openRun, type ScreenRun } from "#test/screenRun.ts";

const app = defineNativeApp({ ...notes.app, parts: { push: notes.parts.push } });

interface PushStory {
	phone?: FakePhone;
	push: ReturnType<typeof fakePush>;
	running?: ScreenRun | undefined;
}

function given<A>(value: A | undefined, missing: string): A {
	if (value === undefined) {
		throw new Error(`${missing}; give the story an installed or web trait`);
	}
	return value;
}

function phoneOf({ phone }: PushStory) {
	return given(phone, "No phone holds the app");
}

function screenOf({ running }: PushStory) {
	return given(running, "The screen is not open").container;
}

function showScreen(container: HTMLElement) {
	const root = createRoot(container);
	root.render(
		<RegistryProvider>
			<PushScreen />
		</RegistryProvider>,
	);
	return root;
}

const open = Effect.fnUntraced(function* (story: PushStory) {
	story.running = yield* openRun((container) => startNative(app, () => showScreen(container), { push }), phoneOf(story).layer);
});

const close = Effect.fnUntraced(function* (story: PushStory) {
	const { running } = story;
	story.running = undefined;
	if (running !== undefined) {
		yield* closeRun(running);
	}
});

function driver(story: PushStory, tell: (line: string) => void) {
	return screenDriver({ act: reactAct, pending: () => false, root: screenOf(story), tell });
}

export const pushPhone = storyKit({
	create: (): PushStory => ({ push: fakePush() }),
	inspect: ({ push: phone, running }) => ({ html: running?.container.innerHTML, questions: phone.questions() }),
	name: "notifications of the notes app",
	stages: ["screen"],
	verbs: (engine, story) => {
		const settles = Effect.suspend(() => driver(engine, story.tell).settle());
		function happens(line: string, action: () => Effect.Effect<void>) {
			return Effect.suspend(() => {
				story.tell(line);
				return act(Effect.suspend(action)).pipe(Effect.andThen(settles));
			});
		}
		return {
			addresses: () => Effect.sync(() => engine.push.addresses()),
			asksForReminders: () => driver(engine, story.tell).click({ name: "Remind me", role: "button" }).pipe(Effect.andThen(settles)),
			finds: (text: RegExp | string) => driver(engine, story.tell).findText(text),
			opensAgain: Effect.fnUntraced(function* (tapped?: string) {
				story.tell(
					tapped === undefined
						? "the phone ends the app, and the person opens it again"
						: `a tap on a notification for ${tapped} opens the closed app`,
				);
				yield* close(engine);
				yield* phoneOf(engine).closesAndReopens(tapped === undefined ? undefined : pushLink(app, tapped));
				yield* open(engine);
				yield* settles;
			}),
			path: () => Effect.sync(() => `${window.location.pathname}${window.location.search}`),
			personAnswers: (answer: "allows" | "refuses") => happens(`the person ${answer} notifications`, () => engine.push.personAnswers(answer)),
			personSets: (allowed: "denied" | "granted") =>
				happens(`the person changes notifications to ${allowed} in the settings and comes back`, () =>
					Effect.andThen(engine.push.personSets(allowed), phoneOf(engine).resumes()),
				),
			phoneChangesToken: (token: string) => happens("the phone gets another address", () => engine.push.changesToken(token)),
			problem: () => Effect.sync(() => screenOf(engine).querySelector('[role="status"]')?.textContent),
			questions: () => Effect.sync(() => engine.push.questions()),
			says: () => Effect.sync(() => screenOf(engine).querySelector("output")?.textContent),
			tapsNotification: (route: string) =>
				happens(`the person taps a notification for ${route}`, () => phoneOf(engine).opensLink(pushLink(app, route))),
		};
	},
});

export function installed(system: PhoneSystem, options: FakePushOptions & { readonly refusal?: string } = {}) {
	const { asksPerson = true, permission = "unasked", refusal } = options;
	const older = asksPerson ? "" : " in a version that lets every app send";
	const limits = refusal === undefined ? "" : ", and gives apps no address";
	return pushPhone.trait("screen", `${system}${older} runs the notes app, whose notifications are ${permission}${limits}`, function* (engine) {
		engine.push = fakePush(options);
		if (refusal !== undefined) {
			yield* engine.push.givesNoToken(refusal);
		}
		engine.phone = yield* fakePhone({ app, host: app.origin, parts: [engine.push], system });
		yield* Effect.addFinalizer(() => close(engine));
		yield* open(engine);
		yield* driver(engine, () => undefined).settle();
	});
}

export function onTheWeb() {
	return pushPhone.trait("screen", "a browser shows the same screen of the notes app", function* (engine) {
		engine.running = yield* openRun((container) => Effect.sync(() => showScreen(container)), Layer.empty);
		yield* Effect.addFinalizer(() => close(engine));
	});
}
