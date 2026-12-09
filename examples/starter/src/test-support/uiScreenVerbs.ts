import { Effect } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { type ScreenFieldTarget, screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { type ScreenSurface, screenView } from "#test-support/screenState.ts";
import { settleScreen } from "#test-support/settleScreen.ts";

export function uiScreenVerbs(engine: ScreenSurface, tell: (line: string) => void) {
	const driver = screenDriver({
		act: async (action) => {
			await reactAct(action);
		},
		root: () => screenView(engine).container.ownerDocument.body,
		tell,
	});
	return {
		accessible: driver.accessible,
		clickControl: driver.click,
		controlText: driver.text,
		controlTexts: (selector: string) =>
			Effect.sync(() => [...screenView(engine).container.querySelectorAll(selector)].map((node) => node.textContent)),
		controlValue: (target: ScreenFieldTarget) => Effect.sync(() => driver.value(target)),
		enterControl: driver.enter,
		findControl: driver.find,
		heading: () => Effect.sync(() => screenView(engine).container.querySelector("h1")?.textContent ?? "no heading"),
		screenContent: () =>
			Effect.sync(() => {
				tell("read the rendered screen");
				return screenView(engine).container;
			}),
		settle: () => settleScreen(engine, tell),
		shown: (selector: string) =>
			Effect.sync(() => (screenView(engine).container.ownerDocument.querySelector(selector) === null ? "hidden" : "shown")),
		submitControl: driver.submit,
	};
}
