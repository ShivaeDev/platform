// What starts as `null` or `[]` and nothing else could never become anything. The sentence is what tsc prints.
export type StuckState<S> = {
	[K in keyof S]: [S[K]] extends [null]
		? `${K & string} would stay null: write identity<Something | null>(null)`
		: [S[K]] extends [readonly never[]]
			? `${K & string} would stay empty: write identity<readonly Something[]>([])`
			: never;
}[keyof S];
