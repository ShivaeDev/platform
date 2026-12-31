// Names that are the same get a number, so that each stays its own.
export function apart(names: readonly string[]) {
	const times = new Map<string, number>();
	return names.map((name) => {
		let own = name;
		let time = times.get(name) ?? 0;
		while (times.has(own)) {
			time += 1;
			own = `${name} ${time + 1}`;
		}
		times.set(name, time).set(own, times.get(own) ?? 0);
		return own;
	});
}
