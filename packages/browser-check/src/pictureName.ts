import type { Look, Size } from "#Look.ts";

interface Shown {
	readonly person: string | undefined;
	readonly size: Size;
	readonly theme: Look["theme"];
	readonly url: URL;
}

function pageName({ pathname, search }: URL) {
	return `${pathname}${search}`.replaceAll(/[^a-z0-9]+/giu, "-").replaceAll(/^-|-$/gu, "") || "home";
}

export function pictureName({ person, size, theme, url }: Shown) {
	const parts = [pageName(url), person?.split("@")[0], size.name, theme === "light" ? theme : undefined];
	return parts.filter((part) => part !== undefined).join("-");
}
