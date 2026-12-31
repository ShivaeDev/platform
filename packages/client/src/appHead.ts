export interface AppHead {
	readonly description: string | undefined;
	readonly title: string | undefined;
}

// A page that the build has finished carries its own words. What index.html says about the whole app stands beside them, for the next page.
export function appHead(): AppHead {
	if (typeof document === "undefined") {
		return { description: undefined, title: undefined };
	}
	return {
		description: document.querySelector<HTMLElement>("meta[name=description][data-default]")?.dataset.default,
		title: document.querySelector<HTMLElement>("title[data-default]")?.dataset.default,
	};
}
