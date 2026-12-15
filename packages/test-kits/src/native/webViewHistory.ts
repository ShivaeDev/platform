import type { PageHistory } from "@shivaedev/native/client/pageHistory.ts";
import { domHistoryAddresses, domHistoryIndex } from "@shivaedev/test-story/server/adapters/domHistoryIndex.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";

// The page's history as the phone's WebView keeps it from where the app started. Android's back button leaves out an entry once the page
// added the next one without a tap, as it does for a link, and the Navigation API counts every entry.
export function webViewHistory(system: PhoneSystem) {
	let first = domHistoryIndex();
	const untapped = new Set<number>();
	const page: PageHistory = { addressesBefore: () => domHistoryAddresses().slice(first), canGoBack: () => domHistoryIndex() > first };
	return {
		backButtonCanGoBack: () => {
			const earlier = Array.from({ length: Math.max(domHistoryIndex() - first, 0) }, (_, index) => first + index);
			return earlier.some((entry) => !untapped.has(entry));
		},
		// The updater's plugin opens the page it started at the page's bare origin, as a new entry unless the current one has that address
		// already, which an iPhone compares to the letter. Android's plugin clears the entries before the current one first.
		opensStartedPage: () => {
			if (system === "Android") {
				first = domHistoryIndex();
				untapped.clear();
			}
			const { host, href, protocol } = window.location;
			if (href === new URL(`${protocol}//${host}`).href) {
				window.history.replaceState(null, "", "/");
			} else {
				window.history.pushState(null, "", "/");
			}
		},
		page,
		restart: () => {
			first = domHistoryIndex();
			untapped.clear();
		},
		withoutTap: (navigate: () => void) => {
			const before = domHistoryIndex();
			navigate();
			if (domHistoryIndex() > before) {
				untapped.add(before);
			}
		},
	};
}

export type WebViewHistory = ReturnType<typeof webViewHistory>;
