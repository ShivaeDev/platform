// A number is written the way the reader's language writes it, such as 1,260.
export function shownValue<A>(value: A | number): A | string {
	return typeof value === "number" ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : value;
}
