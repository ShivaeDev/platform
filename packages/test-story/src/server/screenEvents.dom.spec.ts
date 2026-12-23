import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { eventScreen, noPending, pendingStream } from "#test/eventScreen.ts";

const UNSETTLED =
	"died: The screen did not settle within 40ms.\nStill busy: pending\nhelp: Release held requests and check the app's pending signal and renderer act adapter.\nScreen: Loading";

eventScreen.it(
	"every wait lasts until a stream reports the pending work done, even when the screen already shows its target",
	[pendingStream],
	function* ({ complete, finished, paint, progress, startsFinding, startsFindingText, startsGone, startsSettling, subscriptionState }) {
		yield* startsSettling();
		yield* startsFinding("output");
		yield* startsFindingText("Still loading");
		yield* startsGone("button");
		yield* paint("Still loading");
		yield* outcomes([
			["settle", () => progress("settle"), "waiting"],
			["find", () => progress("find"), "waiting"],
			["findText", () => progress("findText"), "waiting"],
			["gone", () => progress("gone"), "waiting"],
		]);

		yield* complete();

		yield* outcomes([
			["settle", () => finished("settle"), "succeeded"],
			["find", () => finished("find"), "Still loading"],
			["findText", () => finished("findText"), "succeeded"],
			["gone", () => finished("gone"), "succeeded"],
			["the stream", () => subscriptionState(), "unsubscribed"],
		]);
	},
);

eventScreen.it(
	"find reads a sampled signal again after each render, then waits for its target",
	[],
	function* ({ completeAndPaint, finished, paint, progress, startsFinding }) {
		yield* startsFinding("output");
		expect(yield* progress("find")).toBe("waiting");

		yield* completeAndPaint("Almost");
		expect(yield* finished("find")).toBe("Almost");

		yield* startsFinding({ name: "Ready", role: "status" });
		expect(yield* progress("find")).toBe("waiting");

		yield* paint("Ready");
		expect(yield* finished("find")).toBe("Ready");
	},
);

eventScreen.it(
	"without a pending signal, find sees a new name on its target and a root that replaced the last one",
	[noPending],
	function* ({ finished, progress, renameOutput, replaceScreen, startsFinding }) {
		yield* startsFinding({ name: "Ready", role: "status" });
		expect(yield* progress("find")).toBe("waiting");
		yield* renameOutput("Ready");
		expect(yield* finished("find")).toBe("Loading");

		yield* startsFinding({ name: "Replaced", role: "status" });
		yield* replaceScreen("Replaced");
		expect(yield* finished("find")).toBe("Replaced");
	},
);

eventScreen.it(
	"a wait whose pending work never finishes says so at its timeout and leaves the stream",
	[pendingStream],
	function* ({ cancelSettling, find, settle, startsSettling, subscriptionState }) {
		yield* outcomes([
			["settle", () => attempt(settle({ timeoutMs: 40 })), UNSETTLED],
			["find", () => attempt(find("output", { timeout: 40 })), UNSETTLED],
			["the stream", () => subscriptionState(), "unsubscribed"],
		]);

		yield* startsSettling();
		expect(subscriptionState()).toBe("subscribed");
		yield* cancelSettling();
		expect(subscriptionState()).toBe("unsubscribed");
	},
);
