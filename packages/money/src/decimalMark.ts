export type Mark = "," | ".";

// How a language writes numbers: 1,234.50 in English and 1.234,50 in German.
export function decimalMark(locale?: string): Mark {
	return new Intl.NumberFormat(locale).format(0.5).includes(",") ? "," : ".";
}

const BEFORE_CENTS = new Map<string | undefined, Mark>([
	[",", "."],
	[".", ","],
]);

// The mark before the cents, where each language of the person parts thousands by the other one. By 12,505 a German with an English browser
// and a Swiss, who writes 12'505, may mean 12.50 and a digit too many.
export function certainMark(languages: readonly (string | undefined)[]): Mark | undefined {
	const groups = new Set(languages.map((each) => new Intl.NumberFormat(each).formatToParts(12_345).find(({ type }) => type === "group")?.value));
	return groups.size === 1 ? BEFORE_CENTS.get([...groups][0]) : undefined;
}
