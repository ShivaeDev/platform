// What somebody puts into a component that serves every type comes out with their own, and an option settles the conditional type that hangs
// on it. TypeScript can follow neither. Nothing here comes from outside, so nothing is there to decode.
export function trusted<T>(value: unknown): T;
export function trusted(value: unknown): unknown {
	return value;
}
