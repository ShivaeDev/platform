import { Effect } from "effect";
import { startClient } from "@shivaedev/react/client/start.ts";
import { type FakePushOptions, fakePush } from "@shivaedev/test-kits/native/adapters/fakePush.ts";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import type { PhoneSystem } from "@shivaedev/test-kits/native/adapters/phonePlugins.ts";
import { type InstalledPhone, installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { phoneSteps } from "@shivaedev/test-kits/native/phoneSteps.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { push } from "#client/parts/push.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import { pushLink } from "#pushLink.ts";
import { browserScreen } from "#test/browserScreen.ts";
import { notes } from "#test/notes.ts";
import { PushScreen } from "#test/push/Screen.tsx";
import { reportReceiver, reportsTo } from "#test/updates/reportReceiver.ts";

const app = defineNativeApp({ ...notes.app, parts: { push: notes.parts.push } });

type FakeHost = Effect.Success<ReturnType<typeof reportReceiver>>;

interface PushStory {
	host?: FakeHost;
	phone?: InstalledPhone;
	push: ReturnType<typeof fakePush>;
}

function driver({ phone }: PushStory, tell: (line: string) => void) {
	return phone?.driver(tell) ?? browserScreen(tell);
}

export const pushPhone = storyKit({
	create: (): PushStory => ({ push: fakePush() }),
	inspect: ({ push: phone }) => ({ html: document.body.innerHTML, questions: phone.questions() }),
	name: "notifications of the notes app",
	stages: ["screen"],
	verbs: (engine, story) => {
		const settles = Effect.suspend(() => driver(engine, story.tell).settle());
		function happens(line: string, action: () => Effect.Effect<void>) {
			return Effect.suspend(() => {
				story.tell(line);
				return phoneOf(engine).happens(action());
			});
		}
		const steps = phoneSteps(engine, story.tell);
		return {
			...steps,
			addresses: () => Effect.sync(() => engine.push.addresses()),
			asksForReminders: () => driver(engine, story.tell).click({ name: "Remind me", role: "button" }).pipe(Effect.andThen(settles)),
			finds: (text: RegExp | string) => driver(engine, story.tell).findText(text),
			path: () => Effect.sync(() => `${window.location.pathname}${window.location.search}`),
			personAnswers: (answer: "allows" | "refuses") => happens(`the person ${answer} notifications`, () => engine.push.personAnswers(answer)),
			personSets: (allowed: "denied" | "granted") =>
				happens(`the person changes notifications to ${allowed} in the settings and comes back`, () =>
					Effect.andThen(engine.push.personSets(allowed), phoneOf(engine).resumes()),
				),
			phoneChangesToken: (token: string) => happens("the phone gets another address", () => engine.push.changesToken(token)),
			phoneKnowsStarts: (starts: string | null) =>
				happens(`the iPhone says that a Live Activity starts at ${starts ?? "no address"}`, () => engine.push.knowsStarts(starts)),
			problem: () => Effect.sync(() => document.querySelector('[role="status"]')?.textContent),
			questions: () => Effect.sync(() => engine.push.questions()),
			received: () =>
				Effect.andThen(
					settles,
					Effect.sync(() => reportsTo(engine.host)),
				),
			says: () => Effect.sync(() => document.querySelector("output")?.textContent),
			tapsNotification: (route: string, running: "closed" | "open") => {
				story.tell(`the person taps a notification for ${route}`);
				return steps.opensLink(pushLink(app, route), running);
			},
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
		engine.host = yield* reportReceiver(() => true);
		engine.phone = yield* installedPhone({
			app,
			host: engine.host.url,
			parts: [engine.push],
			start: () => startNative(app, () => startClient(<PushScreen />), { push }),
			system,
		});
		yield* engine.phone.opens();
	});
}

export function onTheWeb() {
	return pushPhone.trait("screen", "a browser shows the same screen of the notes app", () => Effect.asVoid(render(<PushScreen />)));
}
