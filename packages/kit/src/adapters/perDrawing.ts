// `h` is new for each drawing of a component. Something inside may be drawn again with the same `h`, and starts anew then.
export function perDrawing<A>(make: () => A) {
	const kept = new WeakMap<object, A>();
	return (h: object) => {
		const found = kept.get(h);
		if (found !== undefined) {
			return found;
		}
		const made = make();
		kept.set(h, made);
		queueMicrotask(() => kept.delete(h));
		return made;
	};
}
