// Each service in a tuple of its own, because the compiler would print a plain union by its alias, without one name.
type Named<TMissing> = TMissing extends unknown ? readonly [TMissing] : never;
// A mistake elsewhere in the app makes a service `any`. Its own error names it, so this one would only stand in front of it.
export type Provided<TNeeds, TMissing> = [0] extends [1 & TMissing]
	? unknown
	: [TMissing] extends [never]
		? unknown
		: { readonly [TKey in keyof TNeeds]: Named<TMissing> };
