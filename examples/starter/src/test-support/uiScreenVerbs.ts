import { Effect } from "effect";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { AppScreen } from "#test-support/appScreen.tsx";

export function uiScreenVerbs(engine: AppScreen, tell: (line: string) => void) {
	const driver = screenDriver({
		act: reactAct,
		activity: engine.activity,
		pending: () => engine.pending(),
		root: () => engine.view.container,
		sync: engine.sync,
		tell,
		transport: engine.transport,
	});
	function texts(selector: string, root: HTMLElement = engine.view.container) {
		return [...root.querySelectorAll(selector)].map((node) => node.textContent);
	}
	return {
		...driver,
		accountRows: () =>
			Effect.sync(() =>
				[...engine.view.container.querySelectorAll("section button[aria-label]")].map((row) => {
					const [label, ...beside] = [...row.querySelectorAll("span")].filter((span) => span.childElementCount === 0).map((span) => span.textContent);
					return [label, beside.join(", ")].filter((part) => part !== "").join(": ");
				}),
			),
		controlTexts: (selector: string) => Effect.sync(() => texts(selector)),
		heading: () => Effect.sync(() => texts("h1")[0] ?? "no heading"),
		notices: () => Effect.sync(() => texts("[role=alert] > p, [role=status] > p", document.body)),
		route: () => Effect.sync(() => engine.history.location.pathname),
	};
}
