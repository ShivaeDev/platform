export function word(bytes: Uint8Array, at: number, little = false) {
	const [first = 0, second = 0] = [bytes[at], bytes[at + 1]];
	return little ? first | (second << 8) : (first << 8) | second;
}
