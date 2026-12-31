import { Effect } from "effect";
import type { OpenedApp } from "@shivaedev/test-kits/ui/openedApp.ts";

export function uiScreenVerbs(engine: OpenedApp, tell: (line: string) => void) {
	function texts(selector: string, root: HTMLElement = engine.view.container) {
		return [...root.querySelectorAll(selector)].map((node) => node.textContent);
	}
	return {
		...engine.driver(tell),
		controlTexts: (selector: string) => Effect.sync(() => texts(selector)),
		heading: () => Effect.sync(() => texts("h1")[0] ?? "no heading"),
		notices: () => Effect.sync(() => texts("[aria-label=Notifications] p", document.body)),
		route: () => Effect.sync(() => engine.history.location.pathname),
	};
}
