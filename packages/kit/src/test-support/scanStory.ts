import { type Duration, Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { BrowserHost } from "effect/ui/html";
import { fakeCamera } from "@shivaedev/test-kits/ui/adapters/fakeCamera.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { personVerbs } from "#test/personVerbs.ts";
import { CountStock } from "#test/uses/CountStock.ts";
import { ScanFood } from "#test/uses/ScanFood.ts";
import { services } from "#test/uses/services.ts";

// A page with a scanner, and what stands before the phone's camera.
export const scanStory = storyKit({
	*create() {
		const camera = yield* fakeCamera;
		const root = document.body.appendChild(document.createElement("div"));
		const pages = [
			BrowserHost.mount(ScanFood, {}, root.appendChild(document.createElement("div"))),
			BrowserHost.mount(CountStock, {}, root.appendChild(document.createElement("div"))),
		] as const;
		yield* Layer.build(Layer.provide(Layer.mergeAll(...pages), services));
		yield* painted;
		return { camera, root };
	},
	inspect: ({ root }) => pageState(root),
	name: "scanner",
	stages: [],
	verbs: ({ camera, root }, { tell }) => ({
		...personVerbs(root, tell),
		...camera,
		timePasses: (time: Duration.Input) => Effect.andThen(TestClock.adjust(time), painted),
	}),
});
