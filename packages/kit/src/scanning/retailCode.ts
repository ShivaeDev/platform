function checkDigitHolds(code: string) {
	const digits = [...code].map(Number);
	const check = digits.pop();
	const sum = digits.toReversed().reduce((total, digit, at) => total + digit * (at % 2 === 0 ? 3 : 1), 0);
	return check === (10 - (sum % 10)) % 10;
}

// The short code on a small American pack leaves zeros out, and its last digit checks the long one.
function longOf(code: string) {
	const [system = "", a = "", b = "", c = "", d = "", e = "", last = "", check = ""] = code;
	if ("012".includes(last)) {
		return `${system}${a}${b}${last}0000${c}${d}${e}${check}`;
	}
	const zeros: Partial<Record<string, string>> = { "3": `${a}${b}${c}00000${d}${e}`, "4": `${a}${b}${c}${d}00000${e}` };
	return `${system}${zeros[last] ?? `${a}${b}${c}${d}${e}0000${last}`}${check}`;
}

// The number of a product if it is whole. One browser reads an American code with 8 or 12 digits and another with 13, so it always has 13 here.
export function retailCode(read: string) {
	const long = /^[01]\d{7}$/u.test(read) && checkDigitHolds(longOf(read)) ? longOf(read) : read;
	const isWhole = /^(?:\d{8}|\d{12,14})$/u.test(long) && checkDigitHolds(long);
	return isWhole ? long.replace(/^(?=\d{12}$)/u, "0") : undefined;
}
