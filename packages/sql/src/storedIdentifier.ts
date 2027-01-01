const IDENTIFIER_BYTES = 63;
const encoder = new TextEncoder();

// PostgreSQL stores identifiers clipped to 63 bytes at a character boundary, and reports that clipped name.
export function storedIdentifier(name: string) {
	let bytes = 0;
	let stored = "";
	for (const character of name) {
		bytes += encoder.encode(character).length;
		if (bytes > IDENTIFIER_BYTES) {
			return stored;
		}
		stored += character;
	}
	return stored;
}
