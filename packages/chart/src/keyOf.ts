// "The last 24 runs" is the same chart when one more comes in, and what a person did to it stays.
// "Week 2 of the plan" is not a count, and two charts with one key would take the page down.
export function keyOf(label: string, rows: number) {
	if (rows < 10) {
		return label;
	}
	const count = rows.toLocaleString("en").replaceAll(",", ",?");
	return label.replace(new RegExp(`(?<![\\d,.])${count}(?= \\p{L})`, "u"), "#");
}
