const DIGITS_AND_MARKS = /[\d.,'’\s+\-−–\u200e\u200f]/gu;

// What people write beside the code and the signs that Intl knows.
const ALSO = new Map([
	["CNY", ["元"]],
	["EUR", ["euro", "euros"]],
	["INR", ["rs"]],
]);

function wordIn(text: string): string {
	return text.replaceAll(DIGITS_AND_MARKS, "").toLowerCase();
}

function signOf(currency: string, currencyDisplay: "narrowSymbol" | "symbol"): string {
	const parts = new Intl.NumberFormat("en", { currency, currencyDisplay, style: "currency" }).formatToParts(0);
	return parts.find(({ type }) => type === "currency")?.value ?? currency;
}

// $12 is no amount in euros. A sign may have the country beside it, as in US$, $US and Skr.
export function isForeign(text: string, currency: string, unit: string): boolean {
	const word = wordIn(text);
	if (word === "") {
		return false;
	}
	const own = [currency, unit, signOf(currency, "symbol"), signOf(currency, "narrowSymbol"), ...(ALSO.get(currency) ?? [])].map(wordIn);
	const code = currency.toLowerCase();
	return !own.some((sign) => word.includes(sign) && code.startsWith(word.replace(sign, "")));
}
