import type { Theme } from "@shivaedev/client/adapters/themeStorage.ts";
import { showTheme } from "@shivaedev/client/showTheme.ts";

const STYLES = "html { background-color: white; } html.dark { background-color: black; }";

export function pageLook() {
	return {
		browserBar: document.querySelector<HTMLMetaElement>("meta[name=theme-color]")?.content,
		page: getComputedStyle(document.documentElement).backgroundColor,
	};
}

// What a browser does with the head the build writes, before the app's own code runs. The document outlives a reload here, so the new page
// first takes back what the last one set.
export function loadsHead(theme: Theme) {
	document.head.innerHTML = `<style>${STYLES}</style>`;
	document.documentElement.className = "";
	document.documentElement.dataset.theme = theme;
	showTheme();
	document.dispatchEvent(new Event("DOMContentLoaded"));
	return pageLook();
}
