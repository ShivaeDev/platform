const LETTERS_A_LINE = 24;

export function linesOf(text: string) {
	const lines: string[] = [];
	for (const word of text.split(/\s+/u)) {
		const last = lines.at(-1);
		if (last === undefined || last.length + word.length >= LETTERS_A_LINE) {
			lines.push(word);
		} else {
			lines[lines.length - 1] = `${last} ${word}`;
		}
	}
	return lines;
}
