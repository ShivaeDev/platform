// What is drawn can read it, however deep it stands. A view draws at once and never waits, so a variable is enough.
export function ambient<A>(outside: A) {
	let current = outside;
	return {
		now: () => current,
		within<B>(value: A, draw: () => B) {
			const before = current;
			current = value;
			try {
				return draw();
			} finally {
				current = before;
			}
		},
	};
}
