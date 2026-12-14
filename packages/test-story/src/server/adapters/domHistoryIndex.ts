import { BrowserWindow } from "happy-dom";
import * as PropertySymbol from "happy-dom/lib/PropertySymbol.js";
import WindowBrowserContext from "happy-dom/lib/window/WindowBrowserContext.js";

// How many entries the document's history holds before the current one. The History API does not say, and a phone's WebView does.
export function domHistoryIndex(target: unknown = window): number {
	const frame = target instanceof BrowserWindow ? new WindowBrowserContext(target).getBrowserFrame() : undefined;
	const history = frame?.[PropertySymbol.history];
	const current = history?.currentItem;
	if (history === undefined || current === undefined || current === null) {
		throw new Error("The document's history is gone.\nhelp: Read it in test-story's DOM environment, while the document is open.");
	}
	return history.items.indexOf(current);
}
