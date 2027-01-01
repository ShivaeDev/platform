const MAX_LINE_LENGTH = 24;

// Breaks the text of a note into lines. This is done here and not by CSS, so that a note has the same lines in every browser and its size is known
// without measuring it. A word that is longer than a line stays whole.
export function wrapText(text: string) {
	const lines: string[] = [];
	for (const word of text.split(/\s+/u)) {
		const currentLine = lines.at(-1);
		const extendedLine = `${currentLine} ${word}`;
		if (currentLine === undefined || extendedLine.length > MAX_LINE_LENGTH) {
			lines.push(word);
		} else {
			lines[lines.length - 1] = extendedLine;
		}
	}
	return lines;
}
