import { type ScreenStyles, screenStyles } from "#server/screenStyles.ts";

const blockDisplays = new Set(["block", "flow-root", "flex", "grid", "list-item", "table", "table-row", "table-caption"]);

// The words of an element as a person reads them, on one line.
export function screenWords(element: HTMLElement, styles?: ScreenStyles): string {
	return screenTextWithout(element, undefined, styles).replace(/\s+/gu, " ").trim();
}

export function deepestWith(elements: readonly HTMLElement[], wanted: (words: string) => boolean): HTMLElement[] {
	const styles = screenStyles();
	const found = elements.filter((element) => styles.isRendered(element) && wanted(screenWords(element, styles)));
	return found.filter((element) => !found.some((other) => element !== other && element.contains(other)));
}

export function screenText(root: HTMLElement): string {
	return screenTextWithout(root, undefined);
}

export function screenTextWithout(root: HTMLElement, leftOut: string | undefined, { isRendered, styleOf } = screenStyles()): string {
	let text = "";
	let boundary = false;
	function append(node: Node) {
		if (!(node.parentElement instanceof HTMLElement && isRendered(node.parentElement))) {
			return;
		}
		const content = node.textContent ?? "";
		if (content.length === 0) {
			return;
		}
		if (boundary && text.length > 0 && !/\s$/u.test(text) && !/^\s/u.test(content)) {
			text += "\n";
		}
		text += content;
		boundary = false;
	}
	function visit(node: Node) {
		if (node.nodeType === Node.TEXT_NODE) {
			append(node);
			return;
		}
		if (leftOut !== undefined && node instanceof HTMLElement && node.matches(leftOut)) {
			return;
		}
		const rendered = node instanceof HTMLElement && isRendered(node);
		const block = rendered && blockDisplays.has(styleOf(node).display);
		if (block || (rendered && node.tagName === "BR")) {
			boundary = true;
		}
		for (const child of node.childNodes) {
			visit(child);
		}
		if (block) {
			boundary = true;
		}
	}
	visit(root);
	return text;
}
