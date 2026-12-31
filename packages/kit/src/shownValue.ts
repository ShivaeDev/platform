// A number is written the way the reader's language writes it, such as 1,260. A small one keeps two digits, because 0.004 is not 0.
const SHORT = { maximumFractionDigits: 2, maximumSignificantDigits: 2, roundingPriority: "morePrecision" } as const;

export function shownValue<A>(value: A | number): A | string {
	return typeof value === "number" ? value.toLocaleString(undefined, SHORT) : value;
}
