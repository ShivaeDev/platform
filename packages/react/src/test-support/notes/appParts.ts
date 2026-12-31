import type { RootOptions } from "react-dom/client";
import type { Theme } from "@shivaedev/client/adapters/themeStorage.ts";

type Breakable = "failure screen" | "menu" | "notice host";

// What an app may bring of its own, and what of it is broken right now.
export interface AppParts {
	readonly broken: Set<Breakable>;
	onCaughtError?: RootOptions["onCaughtError"];
	readonly own: Set<
		| "drafts behind a slow bridge"
		| "error screen"
		| "look for its lists"
		| "failure screen"
		| "marketing pages"
		| "note count in the menu"
		| "notebooks in the menu"
		| "pages in a box"
		| "warm list"
	>;
	// What the diary of each client showed after every commit of React, and one entry for each time the page of today was drawn, so a story also sees what was there for one render.
	readonly shown: Map<string, string[]>;
	theme?: Theme;
}

export function appParts(): AppParts {
	return { broken: new Set(), own: new Set(), shown: new Map() };
}

export function breaks({ broken }: AppParts, part: Breakable): void {
	if (broken.has(part)) {
		throw new Error(`The ${part} is broken`);
	}
}
