// PostgreSQL quotes the value it could not read in its error message. A quoted value can hold quotes and line breaks of its own, so a
// value that ends its line is masked to that end, and one that runs past its line to the end of the text.
const AFTER_COLON =
	/(?<lead>\b(?:for (?:type|enum) [^:\r\n]+|malformed (?:array|record|range) literal|date\/time field value out of range|invalid input syntax for [^:\r\n]+):[ \t]*")(?<value>[^\r\n]*"(?=[ \t]*(?:\r?\n|$))|[\s\S]*)/gu;
const BEFORE_WORDS = /(?<lead>\b(?:value|invalid value) ")[\s\S]*?(?=" (?:is out of range|for "))/gu;

export function maskPostgresValues(text: string, redacted: string): string {
	return text.replaceAll(AFTER_COLON, `$<lead>${redacted}"`).replaceAll(BEFORE_WORDS, `$<lead>${redacted}`);
}
