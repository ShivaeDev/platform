import { isSensitiveKey, REDACTED, redactText, type SensitiveKey } from "#sensitive.ts";

// A quote that nothing closes runs to the end of the text, so every quote is matched where it opens and no later one searches the rest again.
export function redactBrowserText(text: string, sensitive: SensitiveKey = isSensitiveKey, key = ""): string {
	const masked = redactText(text, sensitive, undefined, key);
	return masked.replaceAll(/(?<quote>["`]|(?<![\p{L}\p{N}_])')(?:\\[\s\S]?|(?!\k<quote>)[^\\])*(?:\k<quote>|$)/gu, `$<quote>${REDACTED}$<quote>`);
}
