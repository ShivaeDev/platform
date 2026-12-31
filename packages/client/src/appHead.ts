export interface AppHead {
	readonly description: string | undefined;
	readonly name: string | undefined;
	readonly title: string | undefined;
}

let own: { readonly name: string | undefined } | undefined;

// Read once, because the title is that of the open page from then on.
function ownName() {
	own ??= { name: document.querySelector("head > title")?.textContent || undefined };
	return own.name;
}

// A page that the build has finished carries its own words. What index.html says about the whole app stands beside them, for the next page.
export function appHead(): AppHead {
	if (typeof document === "undefined") {
		return { description: undefined, name: undefined, title: undefined };
	}
	const title = document.querySelector<HTMLElement>("title[data-default]")?.dataset.default;
	return {
		description: document.querySelector<HTMLElement>("meta[name=description][data-default]")?.dataset.default,
		name: title ?? ownName(),
		title,
	};
}
