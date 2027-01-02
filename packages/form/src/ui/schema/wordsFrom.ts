import { String } from "effect";

const BREAKS = /(?<=[\p{Ll}\d])(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}(?!s$|s\p{Lu})\p{Ll})|[_\-\s]+/u;
const IDS = /(?<=[\p{Ll}\d])Ids?$/u;
const AN_ACRONYM = /^\p{Lu}{2,}(?:s|\d*)$/u;

const WRITTEN_OUT: Readonly<Record<string, readonly string[]>> = {
	"%": ["percent"],
	g: ["grams"],
	h: ["hours"],
	kg: ["kilograms", "kilos"],
	km: ["kilometers"],
	l: ["liters"],
	ml: ["milliliters"],
	ms: ["milliseconds"],
};

export function saysUnit(words: string, unit: string): boolean {
	const last = words.toLowerCase().match(/[\p{L}%]+(?=\P{L}*$)/u)?.[0] ?? "";
	return [unit.toLowerCase(), ...(WRITTEN_OUT[unit.toLowerCase()] ?? [])].includes(last);
}

// "restSeconds" reads "Rest" where the unit says the seconds, "clientId" reads "Client", and "photoURL" keeps its capitals.
export function wordsFrom(name: string, unit?: string): string {
	const words = name
		.replace(IDS, "")
		.split(BREAKS)
		.filter((word) => word !== "");
	const named = words.length > 1 && unit !== undefined && saysUnit(words.at(-1) ?? "", unit) ? words.slice(0, -1) : words;
	return String.capitalize(named.map((word) => (AN_ACRONYM.test(word) ? word : word.toLowerCase())).join(" "));
}

const IS_ONE = /(?:us|is|ss|series|news|gas|lens)$/iu;
const LOSES_ONE = /(?:^.ies|movies|cookies|calories)$/iu;

// What one of several is called: "Lines" are made of a "Line". Where this guesses wrong, the row's schema says it in its `title`.
export function oneOf(words: string): string {
	if (IS_ONE.test(words)) {
		return words;
	}
	return LOSES_ONE.test(words) ? words.slice(0, -1) : words.replace(/ies$/u, "y").replace(/(?<=ss|x|ch|sh)es$|s$/u, "");
}
