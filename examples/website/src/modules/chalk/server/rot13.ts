const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

// Moves each lowercase letter 13 places on in the alphabet; doing it twice gives the text back. It keeps rude words unreadable in the code.
export function rot13(text: string) {
	return text.replaceAll(/[a-z]/gu, (letter) => ALPHABET.charAt((ALPHABET.indexOf(letter) + 13) % ALPHABET.length));
}
