import type { Theme } from "#adapters/themeStorage.ts";

type Breakable = "failure screen" | "menu";

// What an app may bring of its own, and what of it is broken right now.
export interface AppParts {
	readonly broken: Set<Breakable>;
	readonly own: Set<
		"drafts behind a slow bridge" | "look for its lists" | "failure screen" | "marketing pages" | "notebooks in the menu" | "warm list"
	>;
	theme?: Theme;
}

export function appParts(): AppParts {
	return { broken: new Set(), own: new Set() };
}

export function breaks({ broken }: AppParts, part: Breakable): void {
	if (broken.has(part)) {
		throw new Error(`The ${part} is broken`);
	}
}
