import { Effect } from "effect";

// The kits here try the screen driver itself, which knows no renderer, so their pages are plain documents.
// The line breaks between their tags are for the reader of the kit and no part of the page.
export const openPage = Effect.fnUntraced(function* (html: string) {
	const container = document.createElement("div");
	container.innerHTML = html.replaceAll(/\n\s*/gu, "");
	document.body.append(container);
	yield* Effect.addFinalizer(() => Effect.sync(() => container.remove()));
	return container;
});

export function partOf(page: ParentNode, selector: string) {
	const found = page.querySelector<HTMLElement>(selector);
	if (found === null) {
		throw new Error(`The page has no ${selector}`);
	}
	return found;
}

export function fieldOf(page: ParentNode, selector: string) {
	const found = partOf(page, selector);
	if (found instanceof HTMLInputElement || found instanceof HTMLSelectElement) {
		return found;
	}
	throw new Error(`The page's ${selector} is no field`);
}

export function onClick(page: ParentNode, selector: string, action: () => void) {
	partOf(page, selector).addEventListener("click", action);
}
