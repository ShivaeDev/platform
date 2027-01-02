// Moves things about by numbers that a law draws, so a failure can be made smaller.
export function shuffled<A>(items: readonly A[], keys: readonly number[]) {
	return items
		.map((item, at) => ({ item, key: keys[at] ?? 0 }))
		.toSorted((one, other) => one.key - other.key)
		.map(({ item }) => item);
}
