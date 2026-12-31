import type { Renderer } from "effect/ui";
import { HOLDS_SUBMIT } from "#earlySubmit.ts";

const MARK = "data-app-state";
const HOLDS = "data-app-holds";

// The build writes what it drew the page from behind the page, so the app takes the page over instead of drawing it anew.
export function stateMarkup(json: string): string {
	return `<script type="application/json" ${MARK}>${json}</script><script ${HOLDS}>${HOLDS_SUBMIT}</script>`;
}

export function isFinished(container: Element): boolean {
	return container.querySelector(`script[${MARK}]`) !== null;
}

export function sentState(container: Element): Renderer.State | undefined {
	const script = container.querySelector(`script[${MARK}]`);
	script?.remove();
	container.querySelector(`script[${HOLDS}]`)?.remove();
	return script === null ? undefined : JSON.parse(script.textContent);
}
