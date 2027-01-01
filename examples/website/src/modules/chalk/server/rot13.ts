const LETTERS = "abcdefghijklmnopqrstuvwxyz";

export function rot13(text: string) {
	return text.replaceAll(/[a-z]/gu, (letter) => LETTERS.charAt((LETTERS.indexOf(letter) + 13) % LETTERS.length));
}
