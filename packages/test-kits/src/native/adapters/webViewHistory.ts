import type { PageHistory } from "@shivaedev/native/client/adapters/pageHistory.ts";
import { domHistoryIndex } from "@shivaedev/test-story/server/adapters/domHistoryIndex.ts";

// The page's history as Android's WebView keeps it from where the app started. Its back button leaves out an entry once the page added the
// next one without a tap, as it does for a link, and its Navigation API counts every entry.
export function webViewHistory() {
	let first = domHistoryIndex();
	const untapped = new Set<number>();
	const page: PageHistory = { canGoBack: () => domHistoryIndex() > first };
	return {
		backButtonCanGoBack: () => {
			const earlier = Array.from({ length: Math.max(domHistoryIndex() - first, 0) }, (_, index) => first + index);
			return earlier.some((entry) => !untapped.has(entry));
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
