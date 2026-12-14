const ENTITIES = new Map([
	['"', "&quot;"],
	["&", "&amp;"],
	["'", "&apos;"],
	["<", "&lt;"],
	[">", "&gt;"],
]);

export function escapeXml(text: string): string {
	return text.replace(/["&'<>]/gu, (character) => ENTITIES.get(character) ?? character);
}
