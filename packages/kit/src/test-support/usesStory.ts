import { type Duration, Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { BrowserHost } from "effect/ui/html";
import { fakeClipboard } from "@shivaedev/test-kits/ui/adapters/fakeClipboard.ts";
import { fakeMicrophone } from "@shivaedev/test-kits/ui/adapters/fakeMicrophone.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { AllUses } from "#test/uses/All.ts";
import { serverVerbs } from "#test/uses/serverVerbs.ts";
import { services } from "#test/uses/services.ts";

export const usesStory = storyKit({
	*create() {
		const server = serverVerbs();
		const clipboard = yield* fakeClipboard;
		const microphone = yield* fakeMicrophone;
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(Layer.provide(BrowserHost.mount(AllUses, {}, root), services));
		yield* painted;
		return { clipboard, microphone, root, server };
	},
	inspect: ({ root }) => pageState(root),
	name: "uses",
	stages: [],
	verbs: ({ clipboard, microphone, root, server }, { tell }) => ({
		...personVerbs(root, tell),
		...server,
		...microphone,
		clipboardRefuses: () => {
			clipboard.refuses = true;
		},
		copied: () => clipboard.copied,
		speaks: (time: Duration.Input) => Effect.andThen(TestClock.adjust(time), painted),
	}),
});
