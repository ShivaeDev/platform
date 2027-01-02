export type Format =
	| { readonly is: "day"; readonly whole: boolean }
	| { readonly currency?: string; readonly is: "number" }
	| { readonly digits: number; readonly is: "zeros" }
	| { readonly is: "length" | "percent" | "time" };

// What Excel writes for its own formats, which a file names only by a number.
const OWN: Readonly<Record<number, string>> = {
	9: "0%",
	10: "0%",
	16: "d-m",
	17: "m-yy",
	18: "h:m",
	19: "h:m",
	20: "h:m",
	21: "h:m",
	45: "h:m",
	46: "[h]:m",
	47: "h:m",
};
const DAYS = [
	[14, 22],
	[27, 36],
	[50, 58],
] as const;

function ownCode(id: number) {
	return OWN[id] ?? (DAYS.some(([from, to]) => id >= from && id <= to) ? "d.m.y" : "0");
}

// [$€-407] or "£" beside the number. Other words, such as pcs, are a unit.
function currencyIn(code: string) {
	const words = [...code.matchAll(/\[\$(?<sign>[^\]-]+)|"(?<quoted>[^"]*)"/gu)].map(({ groups }) => (groups?.sign ?? groups?.quoted ?? "").trim());
	return [...words, ...(code.match(/\p{Sc}/gu) ?? [])].find((word) => /^(?:\p{Sc}|\p{Lu}{3})$/u.test(word));
}

export function formatOf(id: number, given: string | undefined): Format {
	const [code = ""] = (given ?? ownCode(id)).replace(/"[^"]*"|[\\_*]./gu, "").split(";");
	if (/\[(?:h+|m+|s+)\]/iu.test(code)) {
		return { is: "length" };
	}
	const bare = code.replace(/\[[^\]]*\]/gu, "").toLowerCase();
	const hasClock = /[hs]/u.test(bare);
	if (/[dy]/u.test(bare) || (!hasClock && bare.includes("m"))) {
		return { is: "day", whole: hasClock || ["d", "m", "y"].every((part) => bare.includes(part)) };
	}
	if (/^0{2,}$/u.test(bare)) {
		return { digits: bare.length, is: "zeros" };
	}
	if (hasClock) {
		return { is: "time" };
	}
	if (bare.includes("%")) {
		return { is: "percent" };
	}
	const currency = currencyIn(given ?? "");
	return currency === undefined ? { is: "number" } : { currency, is: "number" };
}
