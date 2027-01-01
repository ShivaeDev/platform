import { type Duration, Effect, Exit, Layer, Scope } from "effect";
import { TestClock } from "effect/testing";
import { BrowserHost } from "effect/ui/html";
import { vi } from "vitest";
import { fakeClipboard } from "@shivaedev/test-kits/ui/adapters/fakeClipboard.ts";
import { fakeMicrophone } from "@shivaedev/test-kits/ui/adapters/fakeMicrophone.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { type SaidView, saidPage } from "#test/saidPage.ts";
import { slowClosing } from "#test/slowClosing.ts";
import { tapsOf } from "#test/tapsOf.ts";
import { serverVerbs } from "#test/uses/serverVerbs.ts";
import { services } from "#test/uses/services.ts";

// Each story draws its own small page and does to it what a person in New York or the server does on some day.
const story = storyKit({
	*create() {
		yield* Effect.acquireRelease(
			Effect.sync(() => vi.stubEnv("TZ", "America/New_York")),
			() => Effect.sync(() => vi.unstubAllEnvs()),
		);
		const page = yield* Effect.acquireRelease(Scope.make(), (scope) => Scope.close(scope, Exit.void));
		const root = document.body.appendChild(document.createElement("div"));
		const clipboard = yield* fakeClipboard;
		return { clipboard, microphone: yield* fakeMicrophone, page, root, server: serverVerbs() };
	},
	inspect: ({ root }) => pageState(root),
	name: "drawn page",
	stages: ["draws"],
	verbs: ({ clipboard, microphone, page, root, server }, { tell }) => {
		const person = personVerbs(root, tell);
		return {
			...person,
			...server,
			clipboardRefuses: () => {
				clipboard.refuses = true;
			},
			copied: () => clipboard.copied,
			...microphone,
			happens: (what: string) =>
				person.acts(`${what} happens elsewhere`, () => {
					const box = root.querySelector<HTMLTextAreaElement>("textarea[aria-label='elsewhere']");
					if (box !== null) {
						box.value = what;
						box.dispatchEvent(new InputEvent("input", { bubbles: true }));
					}
				}),
			leaves: () => Effect.andThen(Scope.close(page, Exit.void), painted),
			slides: () => slowClosing,
			tapsTwice: tapsOf(person),
			timePasses: (time: Duration.Input) => Effect.andThen(TestClock.adjust(time), painted),
		};
	},
});

function draws(view: SaidView) {
	return story.trait("draws", "a page of its own", ({ page, root }) =>
		Effect.gen(function* () {
			yield* Layer.buildWithScope(Layer.provide(BrowserHost.mount(saidPage(view), {}, root), services), page);
			yield* painted;
		}),
	);
}

export const drawnStory = { draws, it: story.it };
