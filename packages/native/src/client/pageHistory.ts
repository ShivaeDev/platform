// Android's back button counts no entry that the page left without a tap, such as the one before a link that arrived while the app ran.
// The WebView's Navigation API counts every entry of the page, and alone knows their addresses.
export interface PageHistory {
	readonly addressesBefore: () => readonly string[];
	readonly canGoBack: () => boolean;
}

export const pageHistory: PageHistory = {
	addressesBefore: () => {
		if (typeof navigation !== "object") {
			return [];
		}
		const current = navigation.currentEntry?.index ?? 0;
		return navigation.entries().flatMap(({ index, url }) => (index < current && url !== null ? [url] : []));
	},
	canGoBack: () => typeof navigation === "object" && navigation.canGoBack,
};
