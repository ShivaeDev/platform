// What a page puts into the one component that serves all pages comes out with the page's own types. TypeScript cannot follow that, and nothing
// here comes from outside.
export function trusted<T>(value: unknown): T;
export function trusted(value: unknown): unknown {
	return value;
}
