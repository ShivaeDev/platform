// The input that asks for the page a person turned to. The first one needs no cursor.
export function pageAt<C>(cursors: readonly C[]) {
	const cursor = cursors.at(-1);
	return cursor === undefined ? {} : { cursor };
}
