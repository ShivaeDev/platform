// What nobody sees around a word that somebody copied from a web page or from the contacts of a phone. A mail to such an address never arrives.
const UNSEEN = /[\s\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/u;

// Without a pattern for the end, which would try each space of a long text anew.
export function seen(text: string) {
	let from = 0;
	let to = text.length;
	while (from < to && UNSEEN.test(text.charAt(from))) {
		from += 1;
	}
	while (to > from && UNSEEN.test(text.charAt(to - 1))) {
		to -= 1;
	}
	return text.slice(from, to);
}
