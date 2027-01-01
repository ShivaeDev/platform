import { type Duration, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { historyVerbs } from "#test/uses/historyVerbs.ts";
import { keyVerbs } from "#test/uses/keyVerbs.ts";
import type { Uses } from "#test/uses/open.ts";
import { screenReadouts } from "#test/uses/screenReadouts.ts";

export function adaVerbs(engine: Uses, tell: (line: string) => void) {
	const { becomes, opens: goes, page, pending, work } = engine;
	function root() {
		if (page.container === undefined) {
			throw new Error("Nobody has the app open");
		}
		return page.container;
	}
	const driver = screenDriver({ act: work.act, pending, root, tell });
	const settles = Effect.suspend(() => driver.settle());
	const looks = Effect.promise(() => work.act(async () => undefined));
	return {
		...screenReadouts(root),
		...historyVerbs(engine, driver),
		...keyVerbs(engine, root),
		becomes: (name: "Ada" | "Bob" | null) => Effect.andThen(becomes(name), settles),
		driver,
		goes: (path: string) => Effect.andThen(goes(path), settles),
		looks: () => looks,
		looksAgain: () => Effect.andThen(painted, looks),
		opensOnly: (path: string) => Effect.andThen(goes(path), looks),
		// The browser's own window for a file, with this one chosen in it.
		picksWaitBefore: (name: string, file: File) =>
			Effect.gen(function* () {
				const { showPicker } = HTMLInputElement.prototype;
				HTMLInputElement.prototype.showPicker = function (this: HTMLInputElement) {
					Object.defineProperty(this, "files", { value: [file] });
					queueMicrotask(() => this.dispatchEvent(new Event("change")));
				};
				yield* driver.click({ name, role: "button" });
				yield* looks;
				HTMLInputElement.prototype.showPicker = showPicker;
			}),
		presses: (name: string, role = "button") => Effect.andThen(driver.click({ name, role }), settles),
		pressesOnly: (name: string) => Effect.andThen(driver.click({ name, role: "button" }), looks),
		sees: () => Effect.sync(() => driver.text()),
		seesBelow: (words: string) => Effect.sync(() => driver.text().slice(driver.text().indexOf(words))),
		settles: () => settles,
		ticks: (label: string) => Effect.andThen(driver.click({ label }), settles),
		ticksOnly: (label: string) => Effect.andThen(driver.click({ label }), looks),
		timePasses: (time: Duration.Input) => Effect.andThen(TestClock.adjust(time), looks),
		types: (label: string, words: string) => Effect.andThen(driver.enter({ label }, words), settles),
		typesOnly: (label: string, words: string) => driver.enter({ label }, words),
		waits: (time: Duration.Input) => Effect.andThen(TestClock.adjust(time), settles),
	};
}
