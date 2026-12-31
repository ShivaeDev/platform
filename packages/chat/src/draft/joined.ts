export function joined(first: string, second: string) {
	return [first.trimEnd(), second.trim()].filter((words) => words !== "").join(" ");
}
