// A text as Java and Swift both read it between quotes. The declaration lets no control character through, which the two write differently.
export function quoted(text: string): string {
	return `"${text.replaceAll(/["\\]/gu, String.raw`\$&`)}"`;
}
