type Wrong = Readonly<Record<string, string>>;

// What is wrong with rows by their place in the list, such as `3.email`, by the line in the file that each one stands in.
export function byLine(wrong: Wrong, from: readonly number[]): Readonly<Record<string, Wrong>> {
	const lines: Record<string, Wrong> = {};
	for (const [path, words] of Object.entries(wrong)) {
		const { field = "", place = "" } = /^(?<place>\d+)\.?(?<field>.*)$/u.exec(path)?.groups ?? {};
		const line = place === "" ? undefined : from[Number(place)];
		if (line !== undefined) {
			lines[line] = { ...lines[line], [field]: words };
		}
	}
	return lines;
}

export function ofTheList(wrong: Wrong) {
	return Object.entries(wrong).findLast(([path]) => !/^\d/u.test(path))?.[1] ?? "";
}
