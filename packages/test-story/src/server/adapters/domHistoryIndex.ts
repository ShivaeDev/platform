import { BrowserWindow } from "happy-dom";
import * as PropertySymbol from "happy-dom/lib/PropertySymbol.js";
import WindowBrowserContext from "happy-dom/lib/window/WindowBrowserContext.js";

// The addresses of the entries that the document's history holds before the current one, the oldest first. The History API does not say
// them, and a phone's WebView does.
export function domHistoryAddresses(target: unknown = window): readonly string[] {
	const frame = target instanceof BrowserWindow ? new WindowBrowserContext(target).getBrowserFrame() : undefined;
	const history = frame?.[PropertySymbol.history];
	const current = history?.currentItem;
	if (history === undefined || current === undefined || current === null) {
		throw new Error("The document's history is gone.\nhelp: Read it in test-story's DOM environment, while the document is open.");
	}
	return history.items.slice(0, history.items.indexOf(current)).map(({ href }) => href);
}

// How many entries the document's history holds before the current one.
export function domHistoryIndex(target: unknown = window): number {
	return domHistoryAddresses(target).length;
}
