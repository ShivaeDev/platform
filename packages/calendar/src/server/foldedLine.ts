const LINE_BYTES = 75;

// RFC 5545 folds a line after 75 bytes, and the space that continues it counts.
export function foldedLine(line: string) {
	const encoder = new TextEncoder();
	let all = "";
	let used = 0;
	for (const character of line.replaceAll(/\p{Cc}/gu, " ")) {
		const { length } = encoder.encode(character);
		const fits = used + length <= LINE_BYTES;
		all += fits ? character : `\r\n ${character}`;
		used = fits ? used + length : 1 + length;
	}
	return all;
}
