// What a page puts into the one component that serves all pages comes out with the page's own types, and an option settles the conditional
// type that hangs on it. TypeScript can follow neither. Nothing here comes from outside, so nothing is there to decode.
export function trusted<T>(value: unknown): T;
export function trusted(value: unknown): unknown {
	return value;
}
