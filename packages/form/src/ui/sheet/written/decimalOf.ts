const PLAIN = /^[-+]?\d*(?:[.,]\d+)?-?$/u;
const GROUPED = /^[-+]?\d{1,3}(?:(?:[.,'’\s])\d{2,3})*[.,'’\s]\d{3}(?:[.,]\d+)?-?$/u;

export function isNumber(text: string) {
	return /\d/u.test(text) && (PLAIN.test(text) || GROUPED.test(text));
}

// A Mac and a bank write a minus that is longer than the hyphen, a bookkeeper (45.00), and a craftsman 85,- for whole euros.
export function tidy(text: string) {
	return text
		.trim()
		.replace(/^[−–](?=\d)/u, "-")
		.replace(/^\((?<amount>.*\d)\)$/u, "-$<amount>")
		.replace(/(?<=\d[.,])[-–—]{1,2}$/u, "00");
}

// The sign before the decimals, where the text itself tells it: 1.234 may be a thousand or a little more than one.
export function decimalOf(text: string) {
	const signs = text.replace(/[^.,]/gu, "");
	const last = signs.at(-1);
	if (!isNumber(text) || (last !== "," && last !== ".")) {
		return;
	}
	const other = last === "," ? "." : ",";
	if (signs.includes(other)) {
		return last;
	}
	if (signs.length > 1) {
		return other;
	}
	return /[.,]\d{3}-?$/u.test(text) ? undefined : last;
}
