import type { Renderer } from "effect/ui";

const MARK = "data-app-state";

// The build writes what it drew the page from behind the page, so the app takes the page over instead of drawing it anew.
export function stateMarkup(json: string): string {
	return `<script type="application/json" ${MARK}>${json}</script>`;
}

export function sentState(container: Element): Renderer.State | undefined {
	const script = container.querySelector(`script[${MARK}]`);
	script?.remove();
	return script === null ? undefined : JSON.parse(script.textContent);
}
