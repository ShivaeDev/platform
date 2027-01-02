// A text that looks like a formula is saved with a ' in front, by our tables and by careful people, and the sign is no part of it.
export function typedText(text: string) {
	return text.replace(/^(?<space>\s*)'(?='*\s*[-+=@－＋＝＠])/u, "$<space>");
}
