// A mistake in a page makes what it needs `any`. Its own error names it, and src/client/main.ts would report it once more, in front of that one.
export type Known<TNeeds> = [0] extends [1 & TNeeds] ? never : TNeeds;
