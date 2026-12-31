export type Theme = "dark" | "light" | "system";

export const THEME_KEY = "theme";

function themeIn(text: string | null | undefined): Theme | undefined {
	return text === "dark" || text === "light" || text === "system" ? text : undefined;
}

// A browser that blocks site data throws on the storage itself. The page's attribute then holds the choice until it reloads.
function saved(): string | null {
	try {
		return localStorage.getItem(THEME_KEY);
	} catch {
		return null;
	}
}

export function chosenTheme(): Theme {
	return themeIn(saved()) ?? themeIn(document.documentElement.dataset.theme) ?? "system";
}

// Other tabs hear a choice as a storage event, which the browser does not send to the tab that chose.
export function chooseTheme(theme: Theme): void {
	try {
		localStorage.setItem(THEME_KEY, theme);
	} catch {
		document.documentElement.dataset.theme = theme;
	}
	window.dispatchEvent(new StorageEvent("storage", { key: THEME_KEY, newValue: theme }));
}
