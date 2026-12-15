import type { LinkData } from "#projects/Part.ts";

const PATHS: readonly (readonly [name: string, shape: (value: string) => string])[] = [
	["path", (value) => value],
	["pathPrefix", (value) => `${value}*`],
	["pathPattern", (value) => value],
	["pathAdvancedPattern", (value) => value],
	["pathSuffix", (value) => `*${value}`],
];

// The addresses that a verified intent filter opens, one per site and path, the way Android combines the data elements of a filter.
function linksOf(data: readonly LinkData[]): readonly string[] {
	function values(name: string): readonly string[] {
		return data.map((each) => each[name] ?? "").filter((value) => value !== "");
	}
	const ports = values("port").map((port) => `:${port}`);
	const sites = values("scheme").flatMap((scheme) =>
		values("host").flatMap((host) => (ports.length === 0 ? [""] : ports).map((port) => `${scheme}://${host}${port}`)),
	);
	const paths = PATHS.flatMap(([name, shape]) => values(name).map(shape));
	return sites.flatMap((site) => (paths.length === 0 ? [`${site}/*`] : paths.map((path) => `${site}${path}`)));
}

export function verifiedLinks(filters: readonly (readonly LinkData[])[]): string {
	const links = [...new Set(filters.flatMap(linksOf))].toSorted((left, right) => left.localeCompare(right));
	return links.length === 0 ? "none" : links.join(", ");
}
