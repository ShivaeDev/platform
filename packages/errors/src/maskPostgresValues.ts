// A lead never reads past the next one, so a text of many leads and no value is still read once.
// PostgreSQL quotes the value it could not read in its error message. A quoted value can hold quotes and line breaks of its own, so a
// value that ends its line is masked to that end, and one that runs past its line to the end of the text.
const AFTER_COLON =
	/(?<lead>\b(?:(?:for (?:type|enum)|invalid input syntax for) (?:(?!\bfor (?:type|enum) |\binvalid input syntax for )[^:\r\n])+|malformed (?:array|record|range) literal|date\/time field value out of range):[ \t]*")(?<value>[^\r\n]*"(?=[ \t]*(?:\r?\n|$))|[\s\S]*)/gu;
const BEFORE_WORDS = /(?<lead>\bvalue ")(?:(?!\bvalue ")[\s\S])*?(?=" (?:is out of range|for "))/gu;

export function maskPostgresValues(text: string, redacted: string): string {
	return text.replaceAll(AFTER_COLON, `$<lead>${redacted}"`).replaceAll(BEFORE_WORDS, `$<lead>${redacted}`);
}
