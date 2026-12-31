// A refusal that a module of an app declares itself, for the types alone.
export function own<E>(): { readonly fails?: E } {
	return {};
}
