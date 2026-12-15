// Android's back button counts no entry that the page left without a tap, such as the one before a link that arrived while the app ran.
// The WebView's Navigation API counts every entry of the page.
export interface PageHistory {
	readonly canGoBack: () => boolean;
}

export const pageHistory: PageHistory = { canGoBack: () => typeof navigation === "object" && navigation.canGoBack };
