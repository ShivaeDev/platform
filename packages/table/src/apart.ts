// Names that are the same get a number, so that each stays its own.
export function apart(names: readonly string[]) {
	const taken = new Set<string>();
	return names.map((name) => {
		let own = name;
		for (let time = 2; taken.has(own); time++) {
			own = `${name} ${time}`;
		}
		taken.add(own);
		return own;
	});
}
