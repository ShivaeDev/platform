import { isSensitiveKey, REDACTED, redactText, type SensitiveKey } from "#sensitive.ts";

// A quote that nothing closes runs to the end of the text, so every quote is matched where it opens and no later one searches the rest again.
// Effect UI asks for a forgotten `key` in exactly this way, and without the word nobody knows what to repair.
export function redactBrowserText(text: string, sensitive: SensitiveKey = isSensitiveKey, key = ""): string {
	const masked = redactText(text, sensitive, undefined, key);
	return masked.replaceAll(/(?<quote>["`]|(?<![\p{L}\p{N}_])')(?:\\[\s\S]?|(?!\k<quote>)[^\\])*(?:\k<quote>|$)/gu, (quoted, quote: string) =>
		quoted === "`key`" ? quoted : `${quote}${REDACTED}${quote}`,
	);
}
