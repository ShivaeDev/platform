const FENCE = /^ {0,3}(?<fence>`{3,}(?=[^`]*$)|~{3,})/u;
const ITEM = /^ {0,3}(?:[-+*]|\d{1,9}[.)])(?:\s|$)/u;
// These may go across empty lines, so what follows stays with them.
const HTML_OR_BOX = /^ {0,3}(?:<|:::)/u;
const GOES_ON = /^(?:\s|[-+*](?:\s|$)|\d{1,9}[.)](?:\s|$))/u;

interface Reading {
	readonly fence: string;
	readonly hasItems: boolean;
	readonly isAfterEmpty: boolean;
	readonly takesAll: boolean;
}

function closes(line: string, fence: string) {
	const mark = line.trim();
	return /^ {0,3}\S/u.test(line) && mark.length >= fence.length && mark === fence.charAt(0).repeat(mark.length);
}

function begins(line: string, { fence, isAfterEmpty, takesAll }: Reading) {
	return isAfterEmpty && fence === "" && !takesAll && !GOES_ON.test(line);
}

function after(line: string, now: Reading): Reading {
	if (now.takesAll) {
		return now;
	}
	if (now.fence !== "") {
		return { ...now, fence: closes(line, now.fence) ? "" : now.fence };
	}
	if (line.trim() === "") {
		return { ...now, isAfterEmpty: true };
	}
	const hasItems = ITEM.test(line) || (now.hasItems && !begins(line, now) && !/^[`~]/u.test(line));
	return {
		fence: hasItems ? "" : (FENCE.exec(line)?.groups?.fence ?? ""),
		hasItems,
		isAfterEmpty: false,
		takesAll: HTML_OR_BOX.test(line),
	};
}

// Cuts Markdown at empty lines where nothing goes on, so each piece reads the same alone. An answer grows only in its last piece, and what was read
// and drawn before stays.
export function piecesOf(text: string): readonly string[] {
	const pieces: string[] = [];
	let now: Reading = { fence: "", hasItems: false, isAfterEmpty: false, takesAll: false };
	let piece = "";
	for (const line of text.split(/(?<=\n)/u)) {
		if (begins(line, now)) {
			pieces.push(piece);
			piece = "";
		}
		piece += line;
		now = after(line, now);
	}
	return [...pieces, piece];
}
